export type Role = "admin" | "alumni";
export type MembershipStatus = "Pending" | "Approved" | "Rejected";

export type UserRow = {
  user_id: number;
  username: string;
  password_hash: string;
  role: Role;
  alumni_id: number | null;
  is_active: boolean;
};

export type SessionUser = {
  user_id: number;
  username: string;
  role: Role;
  alumni_id: number | null;
};

export type AlumniRow = {
  alumni_id: number;
  membership_no: string | null;
  first_name: string;
  middle_name: string | null;
  surname: string;
  gender: "Male" | "Female" | "Other" | string;
  work: string | null;
  wife_name: string | null;
  father_name: string | null;
  mother_name: string | null;
  residential_area: string | null;
  status: MembershipStatus;
  created_at: string;
  updated_at: string;
  child_count?: number;
};

export type AccountRow = {
  user_id: number;
  username: string;
  role: Role;
  is_active: boolean;
  membership_no: string | null;
  first_name: string | null;
  surname: string | null;
};

export type AreaStat = { area: string; total: number };

export type ReportRow = {
  membership_no: string | null;
  first_name: string;
  middle_name: string | null;
  surname: string;
  gender: string;
  work: string | null;
  child_count: number;
  wife_name: string | null;
  child_names: string | null;
  father_name: string | null;
  mother_name: string | null;
  residential_area: string | null;
  status: string;
};
