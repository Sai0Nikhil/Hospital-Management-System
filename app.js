/********************************* GLOBAL HELPERS *********************************/
function getData(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

function setData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getCurrentUser() {
  return JSON.parse(localStorage.getItem("currentUser"));
}

function requireRole(allowedRoles) {
  const user = getCurrentUser();
  if (!user || !allowedRoles.includes(user.role)) {
    alert("Unauthorized. Please login again.");
    window.location.href = "index.html";
    return null;
  }
  return user;
}

function logout() {
  localStorage.removeItem("currentUser");
  window.location.href = "index.html";
}

/********************************* DARK MODE *********************************/
function toggleDarkMode() {
  document.body.classList.toggle("dark");
}

/********************************* TOGGLE LOGIN / SIGNUP *********************************/
function showLogin() {
  const loginBox = document.getElementById("loginBox");
  const signupBox = document.getElementById("signupBox");
  if (loginBox && signupBox) {
    loginBox.style.display = "block";
    signupBox.style.display = "none";
  }
}

function showSignup() {
  const loginBox = document.getElementById("loginBox");
  const signupBox = document.getElementById("signupBox");
  if (loginBox && signupBox) {
    loginBox.style.display = "none";
    signupBox.style.display = "block";
  }
}

/********************************* SIGNUP *********************************/
function signup() {
  const name = document.getElementById("signupName").value;
  const username = document.getElementById("signupUsername").value;
  const password = document.getElementById("signupPassword").value;
  const role = document.getElementById("signupRole").value;

  if (!name || !username || !password || !role) {
    alert("All fields required");
    return;
  }

  let users = getData("users");
  if (users.some(u => u.username === username)) {
    alert("Username already exists");
    return;
  }

  let status = role === "doctor" ? "PENDING" : "APPROVED";
  users.push({ name, username, password, role, status });
  setData("users", users);

  alert("Signup successful!");
  showLogin();
}

/********************************* LOGIN *********************************/
function login() {
  const username = document.getElementById("loginUsername").value;
  const password = document.getElementById("loginPassword").value;
  const role = document.getElementById("loginRole").value;

  // ADMIN (HARDCODED)
  if (role === "admin") {
    if (username === "admin" && password === "admin123") {
      localStorage.setItem(
        "currentUser",
        JSON.stringify({ role: "admin", name: "Admin" })
      );
      window.location.href = "admin.html";
      return;
    } else {
      alert("Invalid admin credentials");
      return;
    }
  }

  let users = getData("users");
  let user = users.find(
    u => u.username === username && u.password === password && u.role === role
  );

  if (!user) {
    alert("Invalid login");
    return;
  }

  if (user.role === "doctor" && user.status !== "APPROVED") {
    alert("Doctor not approved yet");
    return;
  }

  localStorage.setItem("currentUser", JSON.stringify(user));

  if (role === "doctor") window.location.href = "doctor.html";
  if (role === "patient") window.location.href = "patient.html";
  if (role === "medical") window.location.href = "medical.html";
}

/********************************* ADMIN DASHBOARD *********************************/
function loadAdmin() {
  const user = requireRole(["admin"]);
  if (!user) return;

  let users = getData("users");
  let doctors = users.filter(u => u.role === "doctor");
  let pending = doctors.filter(d => d.status === "PENDING");

  const totalDoctorsEl = document.getElementById("totalDoctors");
  const pendingDoctorsEl = document.getElementById("pendingDoctors");
  const totalPatientsEl = document.getElementById("totalPatients");
  const pendingDoctorTable = document.getElementById("pendingDoctorTable");

  if (!totalDoctorsEl || !pendingDoctorsEl || !totalPatientsEl || !pendingDoctorTable) return;

  totalDoctorsEl.innerText = doctors.length;
  pendingDoctorsEl.innerText = pending.length;
  totalPatientsEl.innerText = users.filter(u => u.role === "patient").length;

  pendingDoctorTable.innerHTML = "";
  pending.forEach((doc, i) => {
    pendingDoctorTable.innerHTML += `
      <tr>
        <td>${i + 1}</td>
        <td>${doc.name}</td>
        <td>${doc.username}</td>
        <td><span class="pending">${doc.status}</span></td>
        <td>
          <button onclick="approveDoctor('${doc.username}')">Approve</button>
          <button onclick="rejectDoctor('${doc.username}')">Reject</button>
        </td>
      </tr>
    `;
  });

  renderAllUsersTable();
}

function approveDoctor(username) {
  let users = getData("users");
  let user = users.find(u => u.username === username && u.role === "doctor");
  if (user) {
    user.status = "APPROVED";
    setData("users", users);
    alert("Doctor approved");
    loadAdmin();
  }
}

function rejectDoctor(username) {
  let users = getData("users");
  users = users.filter(u => !(u.username === username && u.role === "doctor"));
  setData("users", users);
  alert("Doctor rejected");
  loadAdmin();
}

/********************************* ADMIN: ALL USERS TABLE *********************************/
function renderAllUsersTable() {
  const tbody = document.getElementById("allUsersTable");
  const filterSelect = document.getElementById("adminUserFilter");
  if (!tbody || !filterSelect) return;

  const filterRole = filterSelect.value; // "all" | "doctor" | "patient" | "medical"
  let users = getData("users");

  if (filterRole !== "all") {
    users = users.filter(u => u.role === filterRole);
  }

  tbody.innerHTML = "";
  users.forEach((u, index) => {
    tbody.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${u.name}</td>
        <td>${u.username}</td>
        <td>${u.role}</td>
        <td>${u.status || "-"}</td>
      </tr>
    `;
  });
}

/********************************* APPOINTMENTS *********************************/
// appointment object: {
//   id, doctorUsername, patientUsername,
//   status, age, problem, notes,
//   consultationFee   // number
// }

function getAppointments() {
  return getData("appointments");
}

function setAppointments(list) {
  setData("appointments", list);
}

/********************************* PRESCRIPTIONS *********************************/
// prescription object: {
//   id, appointmentId, doctorUsername, patientUsername,
//   text, createdAt,
//   medicineCost  // number
// }

function getPrescriptions() {
  return getData("prescriptions");
}

function setPrescriptions(list) {
  setData("prescriptions", list);
}

/********************************* PATIENT VIEW *********************************/
function loadPatient() {
  const user = requireRole(["patient"]);
  if (!user) return;

  const welcome = document.getElementById("patientWelcome");
  if (welcome) welcome.innerText = "Welcome " + user.name;

  const users = getData("users");
  const approvedDoctors = users.filter(
    u => u.role === "doctor" && u.status === "APPROVED"
  );

  const doctorTable = document.getElementById("doctorListTable");
  if (doctorTable) {
    doctorTable.innerHTML = "";
    approvedDoctors.forEach((doc, index) => {
      doctorTable.innerHTML += `
        <tr>
          <td>${index + 1}</td>
          <td>Dr. ${doc.name}</td>
          <td>${doc.username}</td>
          <td><span class="approved">${doc.status}</span></td>
          <td>
            <button onclick="selectDoctorForAppointment('${doc.username}')">Select</button>
          </td>
        </tr>
      `;
    });
  }

  renderPatientAppointments(user.username);
  renderPatientPrescriptions(user.username);
  renderPatientBills(user.username);
}

function selectDoctorForAppointment(doctorUsername) {
  const input = document.getElementById("selectedDoctorUsername");
  if (input) {
    input.value = doctorUsername;
  }
}

function submitAppointmentForm() {
  const doctorUsername = document.getElementById("selectedDoctorUsername").value;
  const age = document.getElementById("patientAge").value;
  const problem = document.getElementById("patientProblem").value;
  const notes = document.getElementById("patientNotes").value;

  const patient = getCurrentUser();
  if (!patient || patient.role !== "patient") {
    alert("Please login as patient");
    window.location.href = "index.html";
    return;
  }

  if (!doctorUsername) {
    alert("Please select a doctor first");
    return;
  }
  if (!age || !problem.trim()) {
    alert("Please enter age and problem");
    return;
  }

  let appointments = getAppointments();
  const newAppt = {
    id: Date.now(),
    doctorUsername,
    patientUsername: patient.username,
    status: "PENDING",
    age: parseInt(age, 10),
    problem: problem.trim(),
    notes: notes.trim(),
    consultationFee: 0
  };
  appointments.push(newAppt);
  setAppointments(appointments);

  alert("Appointment request sent");

  document.getElementById("patientAge").value = "";
  document.getElementById("patientProblem").value = "";
  document.getElementById("patientNotes").value = "";

  renderPatientAppointments(patient.username);
}

function renderPatientAppointments(patientUsername) {
  const table = document.getElementById("patientAppointmentsTable");
  if (!table) return;

  const appointments = getAppointments().filter(
    a => a.patientUsername === patientUsername
  );
  const users = getData("users");

  table.innerHTML = "";
  appointments.forEach((appt, index) => {
    const doctor = users.find(u => u.username === appt.doctorUsername);
    const doctorName = doctor ? "Dr. " + doctor.name : appt.doctorUsername;
    table.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${doctorName}</td>
        <td>${appt.age || "-"}</td>
        <td>${appt.problem || "-"}</td>
        <td>${appt.status}</td>
      </tr>
    `;
  });
}

function renderPatientPrescriptions(patientUsername) {
  const table = document.getElementById("patientPrescriptionsTable");
  if (!table) return;

  const prescriptions = getPrescriptions().filter(
    p => p.patientUsername === patientUsername
  );
  const users = getData("users");

  table.innerHTML = "";
  prescriptions.forEach((p, index) => {
    const doctor = users.find(u => u.username === p.doctorUsername);
    const doctorName = doctor ? "Dr. " + doctor.name : p.doctorUsername;
    const dateStr = p.createdAt ? new Date(p.createdAt).toLocaleString() : "-";
    table.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${doctorName}</td>
        <td>${p.text}</td>
        <td>${dateStr}</td>
      </tr>
    `;
  });
}

function renderPatientBills(patientUsername) {
  const table = document.getElementById("patientBillsTable");
  if (!table) return;

  const appointments = getAppointments().filter(
    a => a.patientUsername === patientUsername
  );
  const prescriptions = getPrescriptions();
  const users = getData("users");

  table.innerHTML = "";
  appointments.forEach((appt, index) => {
    const doctor = users.find(u => u.username === appt.doctorUsername);
    const doctorName = doctor ? "Dr. " + doctor.name : appt.doctorUsername;

    const presc = prescriptions.find(p => p.appointmentId === appt.id);
    const consultFee = appt.consultationFee || 0;
    const medCost = presc ? (presc.medicineCost || 0) : 0;
    const total = consultFee + medCost;

    let statusLabel = "Pending doctor approval";
    if (appt.status === "APPROVED") statusLabel = "Consultation payable";
    if (appt.status === "COMPLETED") statusLabel = "Consultation + medicine payable";

    table.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${doctorName}</td>
        <td>₹${consultFee}</td>
        <td>₹${medCost}</td>
        <td>₹${total}</td>
        <td>${statusLabel}</td>
      </tr>
    `;
  });
}
/********************************* DOCTOR VIEW *********************************/
function loadDoctor() {
  const user = requireRole(["doctor"]);
  if (!user) return;

  const welcome = document.getElementById("doctorWelcome");
  if (welcome) welcome.innerText = "Welcome Dr. " + user.name;

  renderDoctorAppointments(user.username);
}

function renderDoctorAppointments(doctorUsername) {
  const table = document.getElementById("doctorAppointmentsTable");
  if (!table) return;

  const appointments = getAppointments().filter(
    a => a.doctorUsername === doctorUsername
  );
  const users = getData("users");

  table.innerHTML = "";
  appointments.forEach((appt, index) => {
    const patient = users.find(u => u.username === appt.patientUsername);
    const patientName = patient ? patient.name : appt.patientUsername;
    table.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${patientName}</td>
        <td>${appt.age || "-"}</td>
        <td>${appt.problem || "-"}</td>
        <td>${appt.status}</td>
        <td>
          <button onclick="updateAppointmentStatus(${appt.id}, 'APPROVED')">Approve</button>
          <button onclick="updateAppointmentStatus(${appt.id}, 'REJECTED')">Reject</button>
          <button onclick="selectAppointmentForPrescription(${appt.id})">Write</button>
        </td>
      </tr>
    `;
  });
}

function updateAppointmentStatus(id, status) {
  let appointments = getAppointments();
  const appt = appointments.find(a => a.id === id);
  if (!appt) return;

  if (status === "APPROVED") {
    let feeStr = prompt("Enter consultation fee (₹):", appt.consultationFee || 0);
    if (feeStr === null) {
      return;
    }
    const fee = parseFloat(feeStr);
    if (!isNaN(fee) && fee >= 0) {
      appt.consultationFee = fee;
    } else {
      alert("Invalid fee, keeping previous value or 0");
    }
  }

  appt.status = status;
  setAppointments(appointments);
  const doctor = getCurrentUser();
  if (doctor && doctor.role === "doctor") {
    renderDoctorAppointments(doctor.username);
  }
}

function selectAppointmentForPrescription(appointmentId) {
  const input = document.getElementById("prescApptId");
  if (input) {
    input.value = appointmentId;
  }
}

function savePrescription() {
  const apptIdStr = document.getElementById("prescApptId").value;
  const text = document.getElementById("prescText").value.trim();
  if (!apptIdStr) {
    alert("Select an appointment first");
    return;
  }
  if (!text) {
    alert("Enter prescription text");
    return;
  }

  const doctor = getCurrentUser();
  if (!doctor || doctor.role !== "doctor") {
    alert("Please login as doctor");
    window.location.href = "index.html";
    return;
  }

  const appointmentId = parseInt(apptIdStr, 10);
  const appointments = getAppointments();
  const appt = appointments.find(a => a.id === appointmentId);
  if (!appt) {
    alert("Appointment not found");
    return;
  }

  let prescriptions = getPrescriptions();
  const existing = prescriptions.find(p => p.appointmentId === appointmentId);
  if (existing) {
    existing.text = text;
    existing.createdAt = new Date().toISOString();
  } else {
    prescriptions.push({
      id: Date.now(),
      appointmentId,
      doctorUsername: doctor.username,
      patientUsername: appt.patientUsername,
      text,
      createdAt: new Date().toISOString(),
      medicineCost: 0
    });
  }
  setPrescriptions(prescriptions);

  alert("Prescription saved and sent to patient & medical");
  document.getElementById("prescText").value = "";
}

/********************************* MEDICAL VIEW *********************************/
function loadMedical() {
  const user = requireRole(["medical"]);
  if (!user) return;

  const welcome = document.getElementById("medicalWelcome");
  if (welcome) welcome.innerText = "Welcome " + user.name;

  renderMedicalPrescriptions();
}

function renderMedicalPrescriptions() {
  const table = document.getElementById("medicalPrescriptionsTable");
  if (!table) return;

  const prescriptions = getPrescriptions();
  const users = getData("users");
  const appointments = getAppointments();

  table.innerHTML = "";
  prescriptions.forEach((p, index) => {
    const doctor = users.find(u => u.username === p.doctorUsername);
    const patient = users.find(u => u.username === p.patientUsername);
    const appt = appointments.find(a => a.id === p.appointmentId);

    const doctorName = doctor ? "Dr. " + doctor.name : p.doctorUsername;
    const patientName = patient ? patient.name : p.patientUsername;
    const dateStr = p.createdAt ? new Date(p.createdAt).toLocaleString() : "-";
    const medicineCost = p.medicineCost || 0;
    const apptStatus = appt ? appt.status : "-";

    table.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${doctorName}</td>
        <td>${patientName}</td>
        <td>${p.text}</td>
        <td>${dateStr}</td>
        <td>
          <button onclick="setMedicineCost(${p.id})">Set Medicine Cost</button>
          <button onclick="markCompleted(${p.appointmentId})">Mark Completed</button>
          <div style="font-size:12px;margin-top:4px;">
            Med Cost: ₹${medicineCost} | Status: ${apptStatus}
          </div>
        </td>
      </tr>
    `;
  });
}

function setMedicineCost(prescriptionId) {
  let prescriptions = getPrescriptions();
  const p = prescriptions.find(x => x.id === prescriptionId);
  if (!p) return;

  let costStr = prompt("Enter medicine cost (₹):", p.medicineCost || 0);
  if (costStr === null) return;
  const cost = parseFloat(costStr);
  if (!isNaN(cost) && cost >= 0) {
    p.medicineCost = cost;
    setPrescriptions(prescriptions);
    renderMedicalPrescriptions();
  } else {
    alert("Invalid cost");
  }
}

function markCompleted(appointmentId) {
  let appointments = getAppointments();
  const appt = appointments.find(a => a.id === appointmentId);
  if (!appt) return;

  appt.status = "COMPLETED";
  setAppointments(appointments);
  alert("Appointment marked as COMPLETED");
  renderMedicalPrescriptions();
}

/********************************* VOICE INPUT FOR PATIENT PROBLEM *********************************/
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition || null;

let problemRecognition = null;

function startProblemVoice() {
  if (!SpeechRecognition) {
    alert("Speech recognition not supported in this browser.");
    return;
  }

  if (!problemRecognition) {
    problemRecognition = new SpeechRecognition();
    problemRecognition.lang = "en-US";
    problemRecognition.interimResults = false;
  }

  const statusEl = document.getElementById("voiceStatus");
  if (statusEl) statusEl.innerText = "Listening...";

  problemRecognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map(r => r[0].transcript)
      .join(" ");
    const problemField = document.getElementById("patientProblem");
    if (problemField) {
      problemField.value = (problemField.value + " " + transcript).trim();
    }
  };

  problemRecognition.onerror = () => {
    const statusElInner = document.getElementById("voiceStatus");
    if (statusElInner) statusElInner.innerText = "Error. Try again.";
  };

  problemRecognition.onend = () => {
    const statusElInner = document.getElementById("voiceStatus");
    if (statusElInner) statusElInner.innerText = "";
  };

  problemRecognition.start();
}