import type { Metadata } from "next";
import { ConfirmForm } from "@/components/ConfirmForm";
import { accountAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { listAccounts } from "@/lib/data";

export const metadata: Metadata = { title: "Accounts" };

export default async function AccountsPage() {
  const me = await requireAdmin();
  const users = await listAccounts();

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">Administration</p>
          <h1>User accounts</h1>
          <p>Activate accounts or issue a one-time password reset.</p>
        </div>
      </div>
      <section className="card card-section">
        <div className="table-wrap table-cards">
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                <th>Linked member</th>
                <th>Account</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.user_id}>
                  <td data-label="Username">
                    <strong>{user.username}</strong>
                  </td>
                  <td data-label="Role" style={{ textTransform: "capitalize" }}>{user.role}</td>
                  <td data-label="Linked member">
                    {user.membership_no || "—"}
                    {user.first_name ? ` · ${user.first_name} ${user.surname ?? ""}` : ""}
                  </td>
                  <td data-label="Account">
                    <span className={user.is_active ? "account-pill account-active" : "account-pill account-inactive"}>
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td data-label="Actions">
                    {user.user_id === me.user_id ? (
                      <span className="lede">This is you</span>
                    ) : (
                      <div className="actions">
                        <form action={accountAction}>
                          <input type="hidden" name="user_id" value={user.user_id} />
                          <button className="btn btn-sm btn-outline" name="action" value={user.is_active ? "deactivate" : "activate"} type="submit">
                            {user.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </form>
                        <ConfirmForm message="Reset this user password?" action={accountAction}>
                          <input type="hidden" name="user_id" value={user.user_id} />
                          <button className="btn btn-sm btn-warning-outline" name="action" value="reset" type="submit">
                            Reset password
                          </button>
                        </ConfirmForm>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="help-note">A reset password is shown once in the confirmation message. Share it privately, and ask the member to change it after signing in.</p>
      </section>
    </>
  );
}
