const departmentAliasMap = {
  "computer science": "cse",
  electronics: "ece",
  "electronics and communication": "ece",
  mechanical: "mech",
  civil: "civil",
  administration: "admin",
  "information technology": "it",
};

const normalizeName = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .join(".");

const normalizeDepartment = (departmentName) => {
  const cleaned = departmentName.trim().toLowerCase().replace(/[^a-z\s]/g, " ");
  const compact = cleaned.split(/\s+/).filter(Boolean).join(" ");

  if (departmentAliasMap[compact]) {
    return departmentAliasMap[compact];
  }

  const initials = compact
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("");

  return initials || compact.replace(/\s+/g, "");
};

const generateInstitutionalEmail = (name, departmentName, domain = "college.com") => {
  const username = normalizeName(name);
  const departmentCode = normalizeDepartment(departmentName);

  return `${username}.${departmentCode}@${domain}`;
};

module.exports = {
  generateInstitutionalEmail,
  normalizeDepartment,
};
