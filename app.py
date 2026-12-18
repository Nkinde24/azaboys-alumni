import os
import io
import csv
import sqlite3
import shutil
import secrets
from datetime import datetime
from functools import wraps
from pathlib import Path

from flask import (
    Flask, render_template, request, redirect, url_for, flash,
    session, send_file, abort
)
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "azaboys_alumni_v2.db"
BACKUP_DIR = BASE_DIR / "backups"
BACKUP_DIR.mkdir(exist_ok=True)

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.secret_key = os.environ.get("AZABOYS_SECRET_KEY") or secrets.token_hex(32)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    with db() as con:
        con.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            user_id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('admin','alumni')),
            alumni_id INTEGER UNIQUE,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(alumni_id) REFERENCES alumni(alumni_id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS alumni (
            alumni_id INTEGER PRIMARY KEY AUTOINCREMENT,
            membership_no TEXT UNIQUE,
            first_name TEXT NOT NULL,
            middle_name TEXT,
            surname TEXT NOT NULL,
            gender TEXT NOT NULL CHECK(gender IN ('Male','Female','Other')),
            work TEXT,
            wife_name TEXT,
            father_name TEXT,
            mother_name TEXT,
            residential_area TEXT,
            status TEXT NOT NULL DEFAULT 'Pending'
                CHECK(status IN ('Pending','Approved','Rejected')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS children (
            child_id INTEGER PRIMARY KEY AUTOINCREMENT,
            alumni_id INTEGER NOT NULL,
            child_name TEXT NOT NULL,
            FOREIGN KEY(alumni_id) REFERENCES alumni(alumni_id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_alumni_surname ON alumni(surname);
        CREATE INDEX IF NOT EXISTS idx_alumni_status ON alumni(status);
        """)

        # Create a one-time default administrator if no admin exists.
        admin = con.execute("SELECT user_id FROM users WHERE role='admin' LIMIT 1").fetchone()
        if not admin:
            username = os.environ.get("AZABOYS_ADMIN_USER", "admin")
            password = os.environ.get("AZABOYS_ADMIN_PASSWORD", "ChangeMe!2026")
            con.execute(
                "INSERT INTO users(username,password_hash,role) VALUES(?,?,?)",
                (username, generate_password_hash(password), "admin")
            )


def login_required(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        with db() as con:
            user = con.execute(
                "SELECT * FROM users WHERE user_id=? AND is_active=1",
                (session["user_id"],)
            ).fetchone()
        if not user:
            session.clear()
            flash("Your account is unavailable. Please contact the administrator.", "warning")
            return redirect(url_for("login"))
        return fn(*args, **kwargs)
    return wrapped


def admin_required(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        with db() as con:
            user = con.execute("SELECT role FROM users WHERE user_id=?", (session["user_id"],)).fetchone()
        if not user or user["role"] != "admin":
            abort(403)
        return fn(*args, **kwargs)
    return wrapped


def current_user():
    if "user_id" not in session:
        return None
    with db() as con:
        return con.execute("SELECT * FROM users WHERE user_id=?", (session["user_id"],)).fetchone()


def children_for(alumni_id):
    with db() as con:
        rows = con.execute(
            "SELECT child_name FROM children WHERE alumni_id=? ORDER BY child_id",
            (alumni_id,)
        ).fetchall()
    return [r["child_name"] for r in rows]


def save_children(con, alumni_id, raw_names):
    names = [x.strip() for x in raw_names.splitlines() if x.strip()]
    con.execute("DELETE FROM children WHERE alumni_id=?", (alumni_id,))
    con.executemany(
        "INSERT INTO children(alumni_id,child_name) VALUES(?,?)",
        [(alumni_id, name[:120]) for name in names]
    )


def next_membership_no(alumni_id):
    return f"AZB-98-01-{alumni_id:05d}"


def get_alumni(alumni_id):
    with db() as con:
        row = con.execute("SELECT * FROM alumni WHERE alumni_id=?", (alumni_id,)).fetchone()
    return row


@app.context_processor
def inject_globals():
    return {"logged_user": current_user(), "current_year": datetime.now().year}


@app.route("/")
def index():
    if "user_id" not in session:
        return redirect(url_for("login"))
    return redirect(url_for("dashboard"))


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        with db() as con:
            user = con.execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
        if user and user["is_active"] and check_password_hash(user["password_hash"], password):
            session.clear()
            session["user_id"] = user["user_id"]
            flash("Welcome to Azaboys Alumni.", "success")
            return redirect(url_for("dashboard"))
        flash("Invalid username or password, or account is inactive.", "danger")
    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    flash("You have been logged out.", "info")
    return redirect(url_for("login"))


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        f = request.form
        required = ["username", "password", "first_name", "surname", "gender"]
        if any(not f.get(k, "").strip() for k in required):
            flash("Please complete all required fields.", "warning")
            return render_template("register.html")
        if len(f["password"]) < 10:
            flash("Use a password with at least 10 characters.", "warning")
            return render_template("register.html")
        try:
            with db() as con:
                cur = con.execute("""
                    INSERT INTO alumni(first_name,middle_name,surname,gender,work,wife_name,
                        father_name,mother_name,residential_area,status)
                    VALUES(?,?,?,?,?,?,?,?,?,'Pending')
                """, (
                    f["first_name"].strip(), f.get("middle_name","").strip(),
                    f["surname"].strip(), f["gender"], f.get("work","").strip(),
                    f.get("wife_name","").strip(), f.get("father_name","").strip(),
                    f.get("mother_name","").strip(), f.get("residential_area","").strip()
                ))
                aid = cur.lastrowid
                con.execute("UPDATE alumni SET membership_no=? WHERE alumni_id=?",
                            (next_membership_no(aid), aid))
                save_children(con, aid, f.get("children",""))
                con.execute(
                    "INSERT INTO users(username,password_hash,role,alumni_id) VALUES(?,?,?,?)",
                    (f["username"].strip(), generate_password_hash(f["password"]), "alumni", aid)
                )
            flash("Registration submitted. Your account is pending administrator approval.", "success")
            return redirect(url_for("login"))
        except sqlite3.IntegrityError:
            flash("That username is already in use. Please choose another.", "danger")
    return render_template("register.html")


@app.route("/dashboard")
@login_required
def dashboard():
    user = current_user()
    with db() as con:
        stats = {
            "total": con.execute("SELECT COUNT(*) FROM alumni WHERE status='Approved'").fetchone()[0],
            "pending": con.execute("SELECT COUNT(*) FROM alumni WHERE status='Pending'").fetchone()[0],
            "male": con.execute("SELECT COUNT(*) FROM alumni WHERE status='Approved' AND gender='Male'").fetchone()[0],
            "female": con.execute("SELECT COUNT(*) FROM alumni WHERE status='Approved' AND gender='Female'").fetchone()[0],
            "areas": con.execute("""
                SELECT COALESCE(NULLIF(residential_area,''),'Not provided') area, COUNT(*) total
                FROM alumni WHERE status='Approved'
                GROUP BY area ORDER BY total DESC LIMIT 8
            """).fetchall()
        }
        recent = con.execute("""
            SELECT alumni_id,membership_no,first_name,middle_name,surname,gender,
                   residential_area,status
            FROM alumni ORDER BY alumni_id DESC LIMIT 8
        """).fetchall() if user["role"] == "admin" else []
    return render_template("dashboard.html", stats=stats, recent=recent)


@app.route("/directory")
@login_required
def directory():
    q = request.args.get("q", "").strip()
    user = current_user()
    sql = """SELECT a.*, (SELECT COUNT(*) FROM children c WHERE c.alumni_id=a.alumni_id) child_count
             FROM alumni a WHERE 1=1"""
    args = []
    if user["role"] != "admin":
        sql += " AND a.status='Approved'"
    if q:
        sql += """ AND (a.first_name LIKE ? OR a.middle_name LIKE ? OR a.surname LIKE ?
                  OR a.membership_no LIKE ? OR a.residential_area LIKE ?)"""
        p = f"%{q}%"
        args += [p,p,p,p,p]
    sql += " ORDER BY a.surname,a.first_name"
    with db() as con:
        records = con.execute(sql, args).fetchall()
    return render_template("directory.html", records=records, q=q)


@app.route("/profile", methods=["GET", "POST"])
@login_required
def profile():
    user = current_user()
    if user["role"] == "admin":
        flash("Administrators do not have an alumni profile. Use Alumni Directory to manage records.", "info")
        return redirect(url_for("directory"))
    record = get_alumni(user["alumni_id"])
    if request.method == "POST":
        f = request.form
        if not f.get("first_name","").strip() or not f.get("surname","").strip():
            flash("First Name and Surname are required.", "warning")
        else:
            with db() as con:
                con.execute("""
                    UPDATE alumni SET first_name=?,middle_name=?,surname=?,gender=?,work=?,
                        wife_name=?,father_name=?,mother_name=?,residential_area=?,
                        status='Pending',updated_at=CURRENT_TIMESTAMP WHERE alumni_id=?
                """, (
                    f["first_name"].strip(),f.get("middle_name","").strip(),f["surname"].strip(),
                    f["gender"],f.get("work","").strip(),f.get("wife_name","").strip(),
                    f.get("father_name","").strip(),f.get("mother_name","").strip(),
                    f.get("residential_area","").strip(),user["alumni_id"]
                ))
                save_children(con, user["alumni_id"], f.get("children",""))
            flash("Profile changes submitted for administrator review.", "success")
            return redirect(url_for("profile"))
    record = get_alumni(user["alumni_id"])
    return render_template("profile.html", record=record,
                           children="\n".join(children_for(user["alumni_id"])))


@app.route("/admin/members")
@admin_required
def admin_members():
    status = request.args.get("status", "Pending")
    if status not in ("Pending","Approved","Rejected","All"):
        status = "Pending"
    sql = "SELECT * FROM alumni"
    args = []
    if status != "All":
        sql += " WHERE status=?"
        args.append(status)
    sql += " ORDER BY alumni_id DESC"
    with db() as con:
        records = con.execute(sql, args).fetchall()
    return render_template("admin_members.html", records=records, selected_status=status)


@app.route("/admin/member/<int:alumni_id>/status", methods=["POST"])
@admin_required
def set_status(alumni_id):
    status = request.form.get("status")
    if status not in ("Approved","Rejected","Pending"):
        abort(400)
    with db() as con:
        con.execute("UPDATE alumni SET status=?,updated_at=CURRENT_TIMESTAMP WHERE alumni_id=?",
                    (status, alumni_id))
    flash(f"Membership status changed to {status}.", "success")
    return redirect(url_for("admin_members", status="Pending"))


@app.route("/admin/member/<int:alumni_id>/edit", methods=["GET", "POST"])
@admin_required
def edit_member(alumni_id):
    record = get_alumni(alumni_id)
    if not record:
        abort(404)
    if request.method == "POST":
        f = request.form
        with db() as con:
            con.execute("""
                UPDATE alumni SET first_name=?,middle_name=?,surname=?,gender=?,work=?,
                    wife_name=?,father_name=?,mother_name=?,residential_area=?,
                    updated_at=CURRENT_TIMESTAMP WHERE alumni_id=?
            """, (
                f["first_name"].strip(),f.get("middle_name","").strip(),f["surname"].strip(),
                f["gender"],f.get("work","").strip(),f.get("wife_name","").strip(),
                f.get("father_name","").strip(),f.get("mother_name","").strip(),
                f.get("residential_area","").strip(),alumni_id
            ))
            save_children(con, alumni_id, f.get("children",""))
        flash("Member record updated.", "success")
        return redirect(url_for("admin_members", status="All"))
    return render_template("edit_member.html", record=record,
                           children="\n".join(children_for(alumni_id)))


@app.route("/admin/users", methods=["GET", "POST"])
@admin_required
def admin_users():
    if request.method == "POST":
        uid = request.form.get("user_id", type=int)
        action = request.form.get("action")
        if uid == session["user_id"]:
            flash("You cannot deactivate your own account.", "warning")
        elif action == "activate":
            with db() as con:
                con.execute("UPDATE users SET is_active=1 WHERE user_id=?", (uid,))
            flash("Account activated.", "success")
        elif action == "deactivate":
            with db() as con:
                con.execute("UPDATE users SET is_active=0 WHERE user_id=?", (uid,))
            flash("Account deactivated.", "success")
        elif action == "reset":
            new_password = secrets.token_urlsafe(12)
            with db() as con:
                con.execute("UPDATE users SET password_hash=? WHERE user_id=?",
                            (generate_password_hash(new_password), uid))
            flash(f"Temporary password (share securely): {new_password}", "warning")
        return redirect(url_for("admin_users"))
    with db() as con:
        users = con.execute("""
            SELECT u.user_id,u.username,u.role,u.is_active,a.membership_no,
                   a.first_name,a.surname
            FROM users u LEFT JOIN alumni a ON a.alumni_id=u.alumni_id
            ORDER BY u.user_id
        """).fetchall()
    return render_template("admin_users.html", users=users)


@app.route("/admin/password", methods=["GET", "POST"])
@login_required
def change_password():
    if request.method == "POST":
        old = request.form.get("old_password","")
        new = request.form.get("new_password","")
        user = current_user()
        if not check_password_hash(user["password_hash"], old):
            flash("Current password is incorrect.", "danger")
        elif len(new) < 10:
            flash("New password must contain at least 10 characters.", "warning")
        else:
            with db() as con:
                con.execute("UPDATE users SET password_hash=? WHERE user_id=?",
                            (generate_password_hash(new), user["user_id"]))
            flash("Password updated.", "success")
            return redirect(url_for("dashboard"))
    return render_template("change_password.html")


@app.route("/reports/export.csv")
@admin_required
def export_csv():
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Membership No","First Name","Middle Name","Surname","Gender","Work",
                     "Number of Children","Wife Name","Child Name(s)","Father's Name",
                     "Mother's Name","Residential Area","Status"])
    with db() as con:
        rows = con.execute("""
            SELECT a.*, (SELECT COUNT(*) FROM children c WHERE c.alumni_id=a.alumni_id) child_count,
            (SELECT GROUP_CONCAT(child_name, '; ') FROM children c WHERE c.alumni_id=a.alumni_id) child_names
            FROM alumni a ORDER BY surname,first_name
        """).fetchall()
    for r in rows:
        writer.writerow([r["membership_no"],r["first_name"],r["middle_name"],r["surname"],
                         r["gender"],r["work"],r["child_count"],r["wife_name"],r["child_names"],
                         r["father_name"],r["mother_name"],r["residential_area"],r["status"]])
    mem = io.BytesIO(("\ufeff" + output.getvalue()).encode("utf-8"))
    return send_file(mem, mimetype="text/csv", as_attachment=True,
                     download_name="azaboys_alumni_register.csv")


@app.route("/reports/export.xlsx")
@admin_required
def export_xlsx():
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill, Alignment
    except ImportError:
        flash("Excel export requires openpyxl. Install requirements.txt.", "danger")
        return redirect(url_for("dashboard"))
    with db() as con:
        rows = con.execute("""
            SELECT a.membership_no,a.first_name,a.middle_name,a.surname,a.gender,a.work,
                (SELECT COUNT(*) FROM children c WHERE c.alumni_id=a.alumni_id) child_count,
                a.wife_name,
                (SELECT GROUP_CONCAT(child_name, '; ') FROM children c WHERE c.alumni_id=a.alumni_id) child_names,
                a.father_name,a.mother_name,a.residential_area,a.status
            FROM alumni a ORDER BY surname,first_name
        """).fetchall()
    wb = Workbook()
    ws = wb.active
    ws.title = "Alumni Register"
    headers = ["Membership No","First Name","Middle Name","Surname","Gender","Work",
               "Number of Children","Wife Name","Child Name(s)","Father's Name",
               "Mother's Name","Residential Area","Status"]
    ws.append(headers)
    for cell in ws[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="183153")
        cell.alignment = Alignment(horizontal="center")
    for row in rows:
        ws.append([row[h] for h in [
            "membership_no","first_name","middle_name","surname","gender","work",
            "child_count","wife_name","child_names","father_name","mother_name",
            "residential_area","status"
        ]])
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    for col in ws.columns:
        letter = col[0].column_letter
        maxlen = max(len(str(c.value or "")) for c in col)
        ws.column_dimensions[letter].width = min(max(maxlen + 2, 13), 32)
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return send_file(output, as_attachment=True,
                     download_name="azaboys_alumni_register.xlsx",
                     mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@app.route("/reports/export.pdf")
@admin_required
def export_pdf():
    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import landscape, A4
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
    except ImportError:
        flash("PDF export requires reportlab. Install requirements.txt.", "danger")
        return redirect(url_for("dashboard"))
    with db() as con:
        rows = con.execute("""
            SELECT a.membership_no,a.first_name,a.middle_name,a.surname,a.gender,a.work,
                (SELECT COUNT(*) FROM children c WHERE c.alumni_id=a.alumni_id) child_count,
                a.wife_name,
                (SELECT GROUP_CONCAT(child_name, ', ') FROM children c WHERE c.alumni_id=a.alumni_id) child_names,
                a.father_name,a.mother_name,a.residential_area,a.status
            FROM alumni a ORDER BY surname,first_name
        """).fetchall()
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, pagesize=landscape(A4), rightMargin=18,leftMargin=18,
                            topMargin=24,bottomMargin=24)
    styles = getSampleStyleSheet()
    story = [Paragraph("Azaboys Alumni 1998–2001 Register", styles["Title"]),
             Paragraph(f"Generated: {datetime.now():%d %B %Y %H:%M}", styles["Normal"]),
             Spacer(1, 12)]
    data = [["Member No.","First Name","Middle","Surname","Gender","Work","Children",
             "Wife","Father","Mother","Residential Area","Status"]]
    for r in rows:
        data.append([str(r["membership_no"] or ""),str(r["first_name"] or ""),
                     str(r["middle_name"] or ""),str(r["surname"] or ""),str(r["gender"] or ""),
                     str(r["work"] or ""),str(r["child_count"]),str(r["wife_name"] or ""),
                     str(r["father_name"] or ""),str(r["mother_name"] or ""),
                     str(r["residential_area"] or ""),str(r["status"] or "")])
    table = Table(data, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#183153")),
        ("TEXTCOLOR",(0,0),(-1,0),colors.white),
        ("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),
        ("FONTSIZE",(0,0),(-1,-1),6.5),
        ("GRID",(0,0),(-1,-1),0.35,colors.grey),
        ("VALIGN",(0,0),(-1,-1),"MIDDLE"),
        ("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.white,colors.HexColor("#EEF3F8")]),
        ("LEFTPADDING",(0,0),(-1,-1),3),("RIGHTPADDING",(0,0),(-1,-1),3)
    ]))
    story.append(table)
    doc.build(story)
    output.seek(0)
    return send_file(output, as_attachment=True, download_name="azaboys_alumni_register.pdf",
                     mimetype="application/pdf")


@app.route("/admin/backup", methods=["GET", "POST"])
@admin_required
def backup():
    if request.method == "POST":
        stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        target = BACKUP_DIR / f"azaboys_backup_{stamp}.db"
        source = sqlite3.connect(DB_PATH)
        dest = sqlite3.connect(target)
        try:
            source.backup(dest)
        finally:
            dest.close()
            source.close()
        flash(f"Backup created: {target.name}", "success")
        return redirect(url_for("backup"))
    backups = sorted(BACKUP_DIR.glob("*.db"), reverse=True)
    return render_template("backup.html", backups=backups)


@app.route("/admin/backup/download/<name>")
@admin_required
def download_backup(name):
    safe = secure_filename(name)
    path = BACKUP_DIR / safe
    if not path.exists() or path.parent != BACKUP_DIR:
        abort(404)
    return send_file(path, as_attachment=True, download_name=safe)


@app.route("/admin/backup/restore", methods=["POST"])
@admin_required
def restore_backup():
    name = secure_filename(request.form.get("backup_name",""))
    source_path = BACKUP_DIR / name
    if not source_path.exists() or source_path.suffix != ".db":
        abort(404)
    # Validate the uploaded backup as a SQLite database before replacing current DB.
    try:
        test = sqlite3.connect(f"file:{source_path}?mode=ro", uri=True)
        test.execute("PRAGMA integrity_check").fetchone()
        test.close()
    except sqlite3.Error:
        flash("Selected backup is not a valid SQLite database.", "danger")
        return redirect(url_for("backup"))
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    safety = BACKUP_DIR / f"pre_restore_{stamp}.db"
    shutil.copy2(DB_PATH, safety)
    shutil.copy2(source_path, DB_PATH)
    session.clear()
    flash("Database restored. Please log in again.", "success")
    return redirect(url_for("login"))


@app.errorhandler(403)
def forbidden(_error):
    return render_template("error.html", code=403, message="You do not have permission to access this page."), 403


@app.errorhandler(404)
def not_found(_error):
    return render_template("error.html", code=404, message="The requested page or record was not found."), 404


if __name__ == "__main__":
    init_db()
    # Local development server. For public deployment use a production WSGI server
    # (e.g. Waitress) behind HTTPS; do not expose Flask's debug server to the internet.
    app.run(host=os.environ.get("AZABOYS_HOST", "127.0.0.1"),
            port=int(os.environ.get("AZABOYS_PORT", "5000")), debug=False)
