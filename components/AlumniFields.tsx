const GENDERS = ["Male", "Female", "Other"] as const;

type Values = {
  first_name?: string | null;
  middle_name?: string | null;
  surname?: string | null;
  gender?: string | null;
  work?: string | null;
  residential_area?: string | null;
  wife_name?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
};

function Field({
  id,
  label,
  required,
  children,
  wide,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "field-6" : "field-4"}>
      <label className="form-label" htmlFor={id}>
        {label}
        {required ? " *" : ""}
      </label>
      {children}
    </div>
  );
}

export function AlumniFields({ values, childrenText = "" }: { values?: Values; childrenText?: string }) {
  const value = values ?? {};
  return (
    <>
      <div className="span-all">
        <div className="section-title">Personal details</div>
      </div>
      <Field id="first_name" label="First name" required>
        <input className="form-control" id="first_name" name="first_name" defaultValue={value.first_name ?? ""} required />
      </Field>
      <Field id="middle_name" label="Middle name">
        <input className="form-control" id="middle_name" name="middle_name" defaultValue={value.middle_name ?? ""} />
      </Field>
      <Field id="surname" label="Surname" required>
        <input className="form-control" id="surname" name="surname" defaultValue={value.surname ?? ""} required />
      </Field>
      <Field id="gender" label="Gender" required>
        <select className="form-control" id="gender" name="gender" defaultValue={value.gender ?? ""} required>
          <option value="">Choose</option>
          {GENDERS.map((gender) => (
            <option key={gender} value={gender}>
              {gender}
            </option>
          ))}
        </select>
      </Field>
      <Field id="work" label="Work">
        <input className="form-control" id="work" name="work" defaultValue={value.work ?? ""} placeholder="Optional" />
      </Field>
      <Field id="residential_area" label="Residential area">
        <input className="form-control" id="residential_area" name="residential_area" defaultValue={value.residential_area ?? ""} />
      </Field>
      <div className="span-all">
        <div className="section-title">Family</div>
      </div>
      <Field id="wife_name" label="Wife name">
        <input className="form-control" id="wife_name" name="wife_name" defaultValue={value.wife_name ?? ""} placeholder="Optional" />
      </Field>
      <Field id="father_name" label="Father's name">
        <input className="form-control" id="father_name" name="father_name" defaultValue={value.father_name ?? ""} />
      </Field>
      <Field id="mother_name" label="Mother's name">
        <input className="form-control" id="mother_name" name="mother_name" defaultValue={value.mother_name ?? ""} />
      </Field>
      <div className="span-all">
        <label className="form-label" htmlFor="children">
          Child names
        </label>
        <textarea
          className="form-control"
          id="children"
          name="children"
          rows={3}
          placeholder="Optional. Enter one name per line."
          defaultValue={childrenText}
        />
      </div>
    </>
  );
}
