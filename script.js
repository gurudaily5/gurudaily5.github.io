// Inisialisasi jsPDF
window.jsPDF = window.jspdf.jsPDF;

// Data Storage
let students = [];
let attendance = {};
let achievements = [];
let violations = [];
let agenda = [];
let subjects = [];
let grades = {}; // { studentId: { subjectId: score } }
let classInfo = {};
let teacherInfo = {};
let workPlan = [];
let excelData = [];
let piketSchedule = {};

// State Variables
let currentEditingStudentId = null;
let currentRecordType = '';

// Chart instances
let attendanceChart, recordsChart, gradesChart, individualAttendanceChart, individualRecordsChart, individualGradesChart;

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    loadInitialData();
    setupEventListeners();
    showTab('dashboard', document.querySelector('.sidebar-btn.active'));
});

// --- THEME & UI MANAGEMENT ---
function initializeTheme() {
    const toggle = document.getElementById('themeToggle');
    if (localStorage.getItem('theme') === 'dark') {
        document.documentElement.classList.add('dark');
        toggle.checked = true;
    }
    toggle.addEventListener('change', () => {
        document.documentElement.classList.toggle('dark');
        localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
        if (document.getElementById('dashboard').classList.contains('hidden') === false) {
            updateDashboard();
        }
    });
}

function setupEventListeners() {
    // Mencegah klik kanan dan menampilkan peringatan
    document.addEventListener('contextmenu', function(e) {
        e.preventDefault(); // Mencegah menu konteks default
        showAlert('info', 'Tidak bisa klik kanan', 'Mau kode-kode ya? Ngobrol aja sama yang punya nanti juga dikasih ko!');
    });
    
    // Sidebar Toggle
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('-translate-x-full');
        sidebarOverlay.classList.toggle('hidden');
    });
    sidebarOverlay.addEventListener('click', () => {
        sidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
    });

    // Form Submissions
    document.getElementById('addStudentForm').addEventListener('submit', handleAddStudent);
    document.getElementById('editStudentForm').addEventListener('submit', handleEditStudent);
    document.getElementById('addRecordForm').addEventListener('submit', handleAddRecord);
    document.getElementById('addAgendaForm').addEventListener('submit', handleAddAgenda);
    document.getElementById('classInfoForm').addEventListener('submit', handleSaveClassInfo);
    document.getElementById('settingForm').addEventListener('submit', handleSaveSettings);
    document.getElementById('addWorkPlanForm').addEventListener('submit', handleAddWorkPlan);
    
    // Photo Previews
    document.getElementById('studentPhoto').addEventListener('change', (e) => previewPhoto(e.target, 'previewImage', 'photoPreview'));
    document.getElementById('editStudentPhoto').addEventListener('change', (e) => previewPhoto(e.target, 'editPreviewImage', 'editPhotoPreview'));
    document.getElementById('agendaPhoto').addEventListener('change', (e) => previewPhoto(e.target, 'agendaPreviewImage', 'agendaPhotoPreview'));
}

function showTab(tabName, clickedButton) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.add('hidden'));
    document.querySelectorAll('.sidebar-btn').forEach(btn => btn.classList.remove('active'));
    
    const tabElement = document.getElementById(tabName);
    if (tabElement) {
        tabElement.classList.remove('hidden');
    }
    if (clickedButton) {
        clickedButton.classList.add('active');
    }
    
    // Close mobile sidebar on navigation
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    if (window.innerWidth < 768) { // md breakpoint
        sidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
    }
    
    switch (tabName) {
        case 'dashboard':
            updateDashboard();
            break;
        case 'students':
            loadStudents();
            break;
        case 'attendance':
            loadAttendanceForDate();
            generateDateRangeReport();
            break;
        case 'grades':
            loadGradesTable();
            break;
        case 'records':
            loadRecords();
            break;
        case 'health':
            loadHealthAndNotesTable();
            break;
        case 'workplan':
            loadWorkPlan();
            break;
        case 'agenda':
            loadAgenda();
            break;
        case 'reports':
            populateReportStudentSelect();
            break;
        case 'setting':
            loadSettings();
            break;
    }
}

function loadInitialData() {
    students = JSON.parse(localStorage.getItem('students')) || [];
    attendance = JSON.parse(localStorage.getItem('attendance')) || {};
    achievements = JSON.parse(localStorage.getItem('achievements')) || [];
    violations = JSON.parse(localStorage.getItem('violations')) || [];
    agenda = JSON.parse(localStorage.getItem('agenda')) || [];
    subjects = JSON.parse(localStorage.getItem('subjects')) || [];
    grades = JSON.parse(localStorage.getItem('grades')) || {};
    classInfo = JSON.parse(localStorage.getItem('classInfo')) || {};
    teacherInfo = JSON.parse(localStorage.getItem('teacherInfo')) || {};
    workPlan = JSON.parse(localStorage.getItem('workPlan')) || [];
    piketSchedule = JSON.parse(localStorage.getItem('piketSchedule')) || {};


    if (students.length === 0) {
        addSampleData();
        showAlert('info', 'Selamat Datang!', 'Data contoh telah dimuat. Anda dapat mulai menggunakan aplikasi atau mereset data di menu Setting.');
    }
    if (workPlan.length === 0) {
        addSampleWorkPlan();
    }
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('attendanceDate').value = today;
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    document.getElementById('startDate').value = firstDayOfMonth;
    document.getElementById('endDate').value = today;
    
    populateAllSelects();
}

function populateAllSelects(){
    populateIndividualStudentSelect();
    populateReportStudentSelect();
    populateDashboardStudentSelect();
}

// Student Management
function showAddStudentModal() {
    document.getElementById('addStudentForm').reset();
    document.getElementById('photoPreview').classList.add('hidden');
    openModal('addStudentModal');
}

function handleAddStudent(e) {
    e.preventDefault();
    const photoFile = document.getElementById('studentPhoto').files[0];
    if (photoFile) {
        if (photoFile.size > 1024 * 1024) { // 1MB limit
            showAlert('warning', 'Ukuran File Terlalu Besar', 'Ukuran foto maksimal adalah 1MB untuk menjaga performa.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => saveStudent(event.target.result);
        reader.readAsDataURL(photoFile);
    } else {
        saveStudent(null);
    }
}

function saveStudent(photoData) {
    const newStudent = {
        id: Date.now(),
        nis: document.getElementById('studentNIS').value,
        name: document.getElementById('studentName').value,
        birthPlace: document.getElementById('studentBirthPlace').value,
        birthDate: document.getElementById('studentBirthDate').value,
        gender: document.getElementById('studentGender').value,
        studentPhone: document.getElementById('studentSelfPhone').value,
        parentName: document.getElementById('studentParentName').value,
        parentPhone: document.getElementById('studentParentPhone').value,
        address: document.getElementById('studentAddress').value,
        extracurricular: document.getElementById('studentExtracurricular').value,
        photo: photoData,
        position: '',
        health: { height: '', weight: '', history: '' },
        specialNotes: ''
    };
    students.push(newStudent);
    saveData();
    loadStudents(); 
    populateAllSelects(); 
    closeModal('addStudentModal');
    showAlert('success', 'Sukses!', 'Siswa baru berhasil ditambahkan.');
}

function editStudent(id) {
    const student = students.find(s => s.id === id);
    if (!student) return;
    currentEditingStudentId = id; 
    document.getElementById('editStudentId').value = student.id;
    document.getElementById('editStudentNIS').value = student.nis;
    document.getElementById('editStudentName').value = student.name;
    document.getElementById('editStudentBirthPlace').value = student.birthPlace;
    document.getElementById('editStudentBirthDate').value = student.birthDate;
    document.getElementById('editStudentGender').value = student.gender;
    document.getElementById('editStudentSelfPhone').value = student.studentPhone || '';
    document.getElementById('editStudentParentName').value = student.parentName || '';
    document.getElementById('editStudentParentPhone').value = student.parentPhone;
    document.getElementById('editStudentAddress').value = student.address;
    document.getElementById('editStudentExtracurricular').value = student.extracurricular || '';
    const preview = document.getElementById('editPreviewImage');
    const previewContainer = document.getElementById('editPhotoPreview');
    if (student.photo) {
        preview.src = student.photo;
        previewContainer.classList.remove('hidden');
    } else {
        preview.src = '';
        previewContainer.classList.add('hidden');
    }
    openModal('editStudentModal');
}

function handleEditStudent(e) {
    e.preventDefault();
    const studentId = parseInt(document.getElementById('editStudentId').value);
    const photoFile = document.getElementById('editStudentPhoto').files[0];
    const studentIndex = students.findIndex(s => s.id === studentId);
    if (studentIndex === -1) return;
    
    const existingPhoto = students[studentIndex].photo;
    
    if (photoFile) {
        if (photoFile.size > 1024 * 1024) { // 1MB limit
            showAlert('warning', 'Ukuran File Terlalu Besar', 'Ukuran foto maksimal adalah 1MB.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => updateStudent(studentIndex, event.target.result);
        reader.readAsDataURL(photoFile);
    } else {
        updateStudent(studentIndex, existingPhoto);
    }
}

function updateStudent(index, photoData) {
    students[index] = {
        ...students[index],
        nis: document.getElementById('editStudentNIS').value,
        name: document.getElementById('editStudentName').value,
        birthPlace: document.getElementById('editStudentBirthPlace').value,
        birthDate: document.getElementById('editStudentBirthDate').value,
        gender: document.getElementById('editStudentGender').value,
        studentPhone: document.getElementById('editStudentSelfPhone').value,
        parentName: document.getElementById('editStudentParentName').value,
        parentPhone: document.getElementById('editStudentParentPhone').value,
        address: document.getElementById('editStudentAddress').value,
        extracurricular: document.getElementById('editStudentExtracurricular').value,
        photo: photoData
    };
    saveData();
    loadStudents();
    loadClassInfo();
    populateAllSelects();
    closeModal('editStudentModal');
    showAlert('success', 'Sukses!', 'Data siswa berhasil diperbarui.');
}

function deleteStudent(id) {
    showConfirm('warning', 'Hapus Siswa?', 'Tindakan ini akan menghapus semua data terkait siswa ini (nilai, absensi, dll). Yakin?', () => {
        students = students.filter(s => s.id !== id);
        delete grades[id];
        Object.keys(attendance).forEach(date => delete attendance[date][id]);
        achievements = achievements.filter(a => a.studentId !== id);
        violations = violations.filter(v => v.studentId !== id);

        if (classInfo.president == id) classInfo.president = null;
        if (classInfo.secretary == id) classInfo.secretary = null;
        if (classInfo.treasurer == id) classInfo.treasurer = null;
        saveData();
        loadStudents();
        populateAllSelects();
        showAlert('success', 'Dihapus!', 'Data siswa telah dihapus.');
    });
}

function loadStudents() {
    const container = document.getElementById('studentCardContainer');
    container.innerHTML = '';
    students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => {
        const rewardPoints = achievements.filter(a => a.studentId === student.id).reduce((sum, a) => sum + a.points, 0);
        const violationPoints = violations.filter(v => v.studentId === student.id).reduce((sum, v) => sum + v.points, 0);
        const photoSrc = student.photo || 'https://placehold.co/400x400/EBF4FF/7F9CF5?text=Foto';
        
        const card = `
            <div class="bg-card rounded-lg shadow-md p-5 border-l-4" style="border-color: var(--accent-color);">
                <div class="flex items-start space-x-4">
                    <img src="${photoSrc}" class="w-24 h-24 object-cover rounded-lg border border-default cursor-pointer" onclick="showImageModal('${photoSrc}')">
                    <div class="flex-1">
                        <div class="flex justify-between items-start">
                            <div>
                                <h3 class="text-lg font-bold text-default">${student.name}</h3>
                                <p class="text-sm text-muted">${student.nis}</p>
                            </div>
                            <div class="flex space-x-2">
                                <button onclick="editStudent(${student.id})" class="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">✏️</button>
                                <button onclick="deleteStudent(${student.id})" class="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300">🗑️</button>
                            </div>
                        </div>
                        <div class="mt-3 text-sm text-muted space-y-1">
                            <p><strong>TTL:</strong> ${student.birthPlace}, ${new Date(student.birthDate).toLocaleDateString('id-ID')}</p>
                            <p><strong>Alamat:</strong> ${student.address}</p>
                            <p><strong>Ekskul:</strong> ${student.extracurricular || '-'}</p>
                        </div>
                    </div>
                </div>
                <div class="mt-4 border-t border-default pt-4 text-sm space-y-2">
                     <div class="flex justify-between items-center">
                        <span class="font-semibold text-muted">No. HP Siswa:</span>
                        <span class="text-default">${student.studentPhone || '-'}</span>
                    </div>
                     <div class="flex justify-between items-center">
                        <span class="font-semibold text-muted">Orang Tua/Wali:</span>
                        <span class="text-default">${student.parentName || '-'}</span>
                    </div>
                     <div class="flex justify-between items-center">
                        <span class="font-semibold text-muted">No. HP Ortu:</span>
                        <span class="text-default">${student.parentPhone}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="font-semibold text-green-600">Poin Reward:</span>
                        <span class="font-bold text-green-600">${rewardPoints}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="font-semibold text-red-600">Poin Pelanggaran:</span>
                        <span class="font-bold text-red-600">${violationPoints}</span>
                    </div>
                </div>
                <div class="mt-4 border-t border-default pt-4 text-sm">
                    <label for="note-${student.id}" class="font-semibold text-muted">Catatan Wali Kelas:</label>
                    <textarea id="note-${student.id}" rows="3" class="w-full mt-1 p-2 border border-default rounded-md text-sm">${student.specialNotes || ''}</textarea>
                    <button onclick="saveStudentNote(${student.id})" class="mt-2 bg-green-500 hover:bg-green-600 text-white px-3 py-1 text-xs rounded-md">Simpan Catatan</button>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}

function saveStudentNote(studentId) {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const noteTextarea = document.getElementById(`note-${studentId}`);
    student.specialNotes = noteTextarea.value;

    saveData();
    showAlert('success', 'Tersimpan!', `Catatan untuk ${student.name} berhasil diperbarui.`);
}

// Excel Import Functions
function showExcelImportModal() {
    document.getElementById('excelFileInput').value = '';
    document.getElementById('excelPreview').classList.add('hidden');
    document.getElementById('excelStatus').textContent = '';
    document.getElementById('processExcelBtn').disabled = true;
    openModal('excelImportModal');
}

function downloadExcelTemplate() {
    const templateData = [
        ['NIS', 'NAMA LENGKAP', 'JENIS KELAMIN', 'TEMPAT LAHIR', 'TANGGAL LAHIR', 'ALAMAT', 'NO. HP SISWA', 'NAMA ORANG TUA/WALI', 'NO. HP ORANG TUA/WALI', 'EKSTRAKURIKULER'],
        ['contoh: 2324.10.1235', 'Aji Santoso', 'L', 'Contoh', '2008-01-01', 'Jl. Contoh No. 1', '081234567890', 'Orang Tua Contoh', '089876543210', 'Pramuka, Futsal']
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data Siswa");
    XLSX.writeFile(wb, "template_data_siswa.xlsx");
}

function handleExcelFile(event) {
    const file = event.target.files[0];
    if (!file) {
        document.getElementById('excelStatus').textContent = 'Tidak ada file yang dipilih.';
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert the worksheet to JSON with headers. We pass skip_header: true, because we provide our own headers.
        // We use header: 1 to get a 2D array, which is easier to handle with positional headers.
        excelData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (excelData.length <= 1) {
            showAlert('warning', 'File Kosong', 'File Excel tidak memiliki data atau format tidak sesuai. Silakan gunakan template yang disediakan.');
            document.getElementById('excelPreview').classList.add('hidden');
            document.getElementById('excelStatus').textContent = '';
            document.getElementById('processExcelBtn').disabled = true;
            return;
        }

        // Get headers from the first row and data from the rest of the rows.
        const headers = excelData[0];
        const contentData = excelData.slice(1);
        
        // Show a preview of the data in the modal.
        const previewContainer = document.getElementById('excelPreview');
        const tableHead = document.getElementById('excelPreviewTable').querySelector('thead');
        const tableBody = document.getElementById('excelPreviewTable').querySelector('tbody');
        
        tableHead.innerHTML = `<tr>${headers.map(h => `<th class="px-4 py-2 border-b border-default font-semibold text-muted text-xs">${h}</th>`).join('')}</tr>`;
        tableBody.innerHTML = contentData.slice(0, 10).map(row => `<tr>${row.map(cell => `<td class="px-4 py-2 text-default text-xs">${cell || '-'}</td>`).join('')}</tr>`).join('');
        
        previewContainer.classList.remove('hidden');
        document.getElementById('excelStatus').textContent = `Menampilkan 10 dari ${contentData.length} baris data.`;
        document.getElementById('processExcelBtn').disabled = false;
    };
    reader.readAsArrayBuffer(file);
}

function processExcelData() {
    if (excelData.length <= 1) {
        showAlert('warning', 'Tidak Ada Data', 'Tidak ada data untuk diproses. Silakan unggah file Excel yang valid.');
        return;
    }

    const headers = excelData[0].map(h => h.toUpperCase().trim());
    const contentData = excelData.slice(1);
    let addedCount = 0;
    let updatedCount = 0;

    // Define column indices based on header names
    const nisIndex = headers.indexOf('NIS');
    const nameIndex = headers.indexOf('NAMA LENGKAP');
    const genderIndex = headers.indexOf('JENIS KELAMIN');
    const birthPlaceIndex = headers.indexOf('TEMPAT LAHIR');
    const birthDateIndex = headers.indexOf('TANGGAL LAHIR');
    const addressIndex = headers.indexOf('ALAMAT');
    const studentPhoneIndex = headers.indexOf('NO. HP SISWA');
    const parentNameIndex = headers.indexOf('NAMA ORANG TUA/WALI');
    const parentPhoneIndex = headers.indexOf('NO. HP ORANG TUA/WALI');
    const extracurricularIndex = headers.indexOf('EKSTRAKURIKULER');

    contentData.forEach(row => {
        // Ensure NIS is not null or undefined before processing
        const nis = row[nisIndex] !== undefined && row[nisIndex] !== null ? String(row[nisIndex]).trim() : '';
        // Ensure Name is not null or undefined before processing
        const name = row[nameIndex] !== undefined && row[nameIndex] !== null ? String(row[nameIndex]).trim() : '';
        
        // Skip row if NIS or Name is empty
        if (!nis || !name) {
            console.log("Skipping row due to empty NIS or Name:", row);
            return;
        }

        const existingStudentIndex = students.findIndex(s => s.nis === nis);
        
        // Create a data object from the Excel row
        const studentData = {
            nis: nis,
            name: name,
            gender: String(row[genderIndex] || '').trim().toUpperCase(),
            birthPlace: String(row[birthPlaceIndex] || '').trim(),
            birthDate: String(row[birthDateIndex] || '1970-01-01').trim(),
            address: String(row[addressIndex] || '').trim(),
            studentPhone: String(row[studentPhoneIndex] || '').trim(),
            parentName: String(row[parentNameIndex] || '').trim(),
            parentPhone: String(row[parentPhoneIndex] || '').trim(),
            extracurricular: String(row[extracurricularIndex] || '').trim(),
        };
        
        if (existingStudentIndex > -1) {
            // Update existing student data while preserving their ID, photo, and other app-specific data
            const existingStudent = students[existingStudentIndex];
            students[existingStudentIndex] = { 
                ...existingStudent, 
                ...studentData 
            };
            updatedCount++;
        } else {
            // Add new student
            const newStudent = { 
                id: Date.now() + addedCount, 
                ...studentData,
                photo: null,
                position: '',
                health: { height: '', weight: '', history: '' },
                specialNotes: ''
            };
            students.push(newStudent);
            addedCount++;
        }
    });

    // After processing all data, save and reload the UI
    saveData();
    loadStudents();
    loadClassInfo();
    populateAllSelects();
    closeModal('excelImportModal');
    showAlert('success', 'Import Selesai', `Berhasil menambahkan ${addedCount} siswa baru dan memperbarui ${updatedCount} data siswa.`);
}

// Piket Schedule Functions
function showPiketModal() {
    if (students.length === 0) {
        showAlert('warning', 'Tidak Ada Data Siswa', 'Silakan tambahkan data siswa terlebih dahulu untuk membuat jadwal piket.');
        return;
    }
    if (Object.keys(piketSchedule).length === 0) {
         generatePiketSchedule();
    } else {
         renderPiketSchedule();
    }
    openModal('piketModal');
}

function generatePiketSchedule() {
    const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
    const studentNames = students.map(s => s.name);
    const shuffledStudents = [...studentNames].sort(() => 0.5 - Math.random());
    const studentsPerDay = Math.ceil(shuffledStudents.length / days.length);

    piketSchedule = {};
    let studentIndex = 0;
    days.forEach(day => {
        piketSchedule[day] = [];
        for (let i = 0; i < studentsPerDay; i++) {
            if (studentIndex < shuffledStudents.length) {
                piketSchedule[day].push(shuffledStudents[studentIndex]);
                studentIndex++;
            }
        }
    });
    renderPiketSchedule();
}

function renderPiketSchedule() {
    const container = document.getElementById('piketScheduleContainer');
    container.innerHTML = '';
    
    if (Object.keys(piketSchedule).length === 0) {
         container.innerHTML = `<p class="text-muted text-center">Tidak ada data jadwal piket. Klik 'Acak Jadwal' untuk membuatnya.</p>`;
         return;
    }

    for (const day in piketSchedule) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'p-4 bg-info-card rounded-lg border border-default';
        
        const heading = document.createElement('h4');
        heading.className = 'font-semibold text-default mb-2';
        heading.textContent = `Hari ${day}`;

        const studentList = document.createElement('ul');
        studentList.className = 'list-disc list-inside text-sm text-muted';
        
        piketSchedule[day].forEach((name, index) => {
            const li = document.createElement('li');
            li.textContent = name;
            li.contentEditable = true; // Make it editable
            li.className = 'p-1 my-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-text';
            li.addEventListener('input', (e) => {
                // Update the data model as the user types
                piketSchedule[day][index] = e.target.textContent;
            });
            studentList.appendChild(li);
        });
        
        dayDiv.appendChild(heading);
        dayDiv.appendChild(studentList);
        container.appendChild(dayDiv);
    }
}

function savePiketSchedule() {
     showConfirm('info', 'Simpan Jadwal Piket?', 'Anda yakin ingin menyimpan jadwal piket ini? Jadwal yang sudah ada akan ditimpa.', () => {
        localStorage.setItem('piketSchedule', JSON.stringify(piketSchedule));
        showAlert('success', 'Berhasil Disimpan!', 'Jadwal piket berhasil diperbarui.');
        // Do not close the modal here to allow further editing
     });
}

function clearPiketSchedule() {
     showConfirm('error', 'Hapus Jadwal Piket?', 'Anda yakin ingin menghapus jadwal piket? Tindakan ini tidak dapat dibatalkan.', () => {
        piketSchedule = {};
        saveData();
        renderPiketSchedule(); // Rerender to show empty state
        showAlert('success', 'Berhasil Dihapus!', 'Jadwal piket telah dihapus.');
     });
}


// Attendance Management
function loadAttendanceForDate() {
    const date = document.getElementById('attendanceDate').value;
    const container = document.getElementById('attendanceList');
    container.innerHTML = '';
    if (!attendance[date]) attendance[date] = {};
    
    students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => {
        const attendanceRecord = attendance[date][student.id] || { status: 'belum', notes: '' };
        const { status, notes } = attendanceRecord;
        const div = document.createElement('div');
        div.className = 'p-3 border border-default rounded-lg bg-card';
        div.innerHTML = `<div class="flex items-center justify-between"><span class="font-medium text-default">${student.name}</span><div class="flex space-x-1 sm:space-x-2" data-student-id="${student.id}"><button onclick="setAttendance(this, '${date}', ${student.id}, 'hadir')" class="px-2 sm:px-3 py-1 rounded text-sm ${status === 'hadir' ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-gray-600'}">Hadir</button><button onclick="setAttendance(this, '${date}', ${student.id}, 'sakit')" class="px-2 sm:px-3 py-1 rounded text-sm ${status === 'sakit' ? 'bg-yellow-500 text-white' : 'bg-gray-200 dark:bg-gray-600'}">Sakit</button><button onclick="setAttendance(this, '${date}', ${student.id}, 'izin')" class="px-2 sm:px-3 py-1 rounded text-sm ${status === 'izin' ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-600'}">Izin</button><button onclick="setAttendance(this, '${date}', ${student.id}, 'alpa')" class="px-2 sm:px-3 py-1 rounded text-sm ${status === 'alpa' ? 'bg-red-500 text-white' : 'bg-gray-200 dark:bg-gray-600'}">Alpa</button></div></div><div class="mt-2"><input type="text" placeholder="Catatan (misal: telat 10 menit)" value="${notes}" onchange="setAttendanceNote('${date}', ${student.id}, this.value)" class="w-full border rounded px-2 py-1 text-sm"></div>`;
        container.appendChild(div);
    });
}

function setAttendance(button, date, studentId, status) {
    if (!attendance[date]) attendance[date] = {};
    if (!attendance[date][studentId]) attendance[date][studentId] = { status: '', notes: '' };
    attendance[date][studentId].status = status;
    const buttonGroup = button.parentElement;
    buttonGroup.querySelectorAll('button').forEach(btn => { btn.classList.remove('bg-green-500', 'bg-yellow-500', 'bg-blue-500', 'bg-red-500', 'text-white'); btn.classList.add('bg-gray-200', 'dark:bg-gray-600'); });
    button.classList.remove('bg-gray-200', 'dark:bg-gray-600');
    const colorMap = { hadir: 'bg-green-500', sakit: 'bg-yellow-500', izin: 'bg-blue-500', alpa: 'bg-red-500' };
    button.classList.add(colorMap[status], 'text-white');
}

function setAttendanceNote(date, studentId, notes) {
    if (!attendance[date]) attendance[date] = {};
    if (!attendance[date][studentId]) attendance[date][studentId] = { status: 'belum', notes: '' };
    attendance[date][studentId].notes = notes;
}

function saveTodayAttendance() {
    saveData();
    generateDateRangeReport();
    showAlert('success', 'Tersimpan!', 'Data absensi hari ini telah berhasil disimpan.');
}

function markAllPresent() {
    const date = document.getElementById('attendanceDate').value;
    showConfirm('info', 'Hadir Semua?', `Yakin menandai semua siswa hadir untuk tanggal ${new Date(date).toLocaleDateString('id-ID')}?`, () => {
        if (!attendance[date]) attendance[date] = {};
        students.forEach(student => { attendance[date][student.id] = { status: 'hadir', notes: '' }; });
        loadAttendanceForDate();
        showAlert('success', 'Berhasil!', 'Semua siswa ditandai hadir.');
    });
}

function generateDateRangeReport() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const container = document.getElementById('dateRangeReport');
    if (!startDate || !endDate || new Date(startDate) > new Date(endDate)) { container.innerHTML = ''; return; }
    const stats = { hadir: 0, sakit: 0, izin: 0, alpa: 0, total: 0 };
    Object.keys(attendance).forEach(date => {
        const currentDate = new Date(date);
        if (currentDate >= new Date(startDate) && currentDate <= new Date(endDate)) {
            Object.values(attendance[date]).forEach(rec => { if (stats.hasOwnProperty(rec.status)) { stats[rec.status]++; stats.total++; } });
        }
    });
    const attendancePercentage = stats.total > 0 ? Math.round((stats.hadir / stats.total) * 100) : 0;
    container.innerHTML = `<div class="bg-info-card p-3 rounded mb-3 text-center"><div class="text-lg font-bold text-default">Kehadiran: ${attendancePercentage}%</div></div><div class="bg-green-100 dark:bg-green-900/30 p-2 rounded flex justify-between"><span>✅ Hadir</span><span class="font-bold">${stats.hadir}</span></div><div class="bg-yellow-100 dark:bg-yellow-900/30 p-2 rounded flex justify-between mt-1"><span>🤒 Sakit</span><span class="font-bold">${stats.sakit}</span></div><div class="bg-blue-100 dark:bg-blue-900/30 p-2 rounded flex justify-between mt-1"><span>📝 Izin</span><span class="font-bold">${stats.izin}</span></div><div class="bg-red-100 dark:bg-red-900/30 p-2 rounded flex justify-between mt-1"><span>❌ Alpa</span><span class="font-bold">${stats.alpa}</span></div>`;
    generateIndividualReport();
}

function generateIndividualReport() {
    const studentId = parseInt(document.getElementById('individualStudentSelect').value);
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const container = document.getElementById('individualReport');
    if (!studentId || !startDate || !endDate) { container.innerHTML = ''; return; }
    const stats = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
    Object.keys(attendance).forEach(date => {
        const currentDate = new Date(date);
        if (currentDate >= new Date(startDate) && currentDate <= new Date(endDate)) {
            const rec = attendance[date][studentId];
            if (rec && stats.hasOwnProperty(rec.status)) stats[rec.status]++;
        }
    });
    container.innerHTML = `<div class="bg-green-100 dark:bg-green-900/30 p-2 rounded flex justify-between"><span>✅ Hadir</span><span class="font-bold">${stats.hadir}</span></div><div class="bg-yellow-100 dark:bg-yellow-900/30 p-2 rounded flex justify-between mt-1"><span>🤒 Sakit</span><span class="font-bold">${stats.sakit}</span></div><div class="bg-blue-100 dark:bg-blue-900/30 p-2 rounded flex justify-between mt-1"><span>📝 Izin</span><span class="font-bold">${stats.izin}</span></div><div class="bg-red-100 dark:bg-red-900/30 p-2 rounded flex justify-between mt-1"><span>❌ Alpa</span><span class="font-bold">${stats.alpa}</span></div>`;
}

// Grades Management
function showSubjectModal() {
    loadSubjectList();
    openModal('subjectModal');
}

function addSubject() {
    const subjectName = document.getElementById('newSubjectName').value.trim();
    if (subjectName && !subjects.find(s => s.name.toLowerCase() === subjectName.toLowerCase())) {
        subjects.push({ id: Date.now(), name: subjectName });
        saveData();
        loadSubjectList();
        loadGradesTable();
        document.getElementById('newSubjectName').value = '';
    } else if (subjectName) {
        showAlert('warning', 'Gagal', 'Mata pelajaran sudah ada.');
    }
}

function deleteSubject(id) {
    subjects = subjects.filter(s => s.id !== id);
    Object.keys(grades).forEach(studentId => {
        delete grades[studentId][id];
    });
    saveData();
    loadSubjectList();
    loadGradesTable();
}

function loadSubjectList() {
    const container = document.getElementById('subjectList');
    container.innerHTML = '';
    subjects.sort((a,b) => a.name.localeCompare(b.name)).forEach(subject => {
        container.innerHTML += `<div class="flex justify-between items-center p-2 border border-default rounded"><span>${subject.name}</span><button onclick="deleteSubject(${subject.id})" class="text-red-500 hover:text-red-700">🗑️</button></div>`;
    });
}

function loadGradesTable() {
    const head = document.getElementById('gradesTableHead');
    const body = document.getElementById('gradesTableBody');
    const sortedSubjects = [...subjects].sort((a,b) => a.name.localeCompare(b.name));
    head.innerHTML = `<tr><th class="px-4 py-3 text-left text-xs font-medium text-muted uppercase">Nama Siswa</th>${sortedSubjects.map(s => `<th class="px-4 py-3 text-left text-xs font-medium text-muted uppercase">${s.name}</th>`).join('')}<th class="px-4 py-3 text-left text-xs font-medium text-muted uppercase">Rata-rata</th></tr>`;
    body.innerHTML = '';
    students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => {
        let totalScore = 0;
        let subjectCount = 0;
        const row = document.createElement('tr');
        row.innerHTML = `<td class="px-4 py-3 font-medium text-default">${student.name}</td>`;
        sortedSubjects.forEach(subject => {
            const score = grades[student.id]?.[subject.id] || '';
            if (score && !isNaN(score)) {
                totalScore += parseInt(score);
                subjectCount++;
            }
            row.innerHTML += `<td><input type="number" min="0" max="100" value="${score}" onchange="updateGrade(${student.id}, ${subject.id}, this.value)"></td>`;
        });
        const average = subjectCount > 0 ? (totalScore / subjectCount).toFixed(2) : '-';
        row.innerHTML += `<td class="px-4 py-3 font-semibold text-default">${average}</td>`;
        body.appendChild(row);
    });
}

function updateGrade(studentId, subjectId, score) {
    if (!grades[studentId]) grades[studentId] = {};
    grades[studentId][subjectId] = score;
}

function saveAllGrades() {
    saveData();
    showAlert('success', 'Tersimpan!', 'Semua data nilai berhasil disimpan.');
    loadGradesTable(); 
}

// Health Management
function loadHealthAndNotesTable() {
    const body = document.getElementById('healthTableBody');
    body.innerHTML = '';
    students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => {
        const sHealth = student.health || {};
        body.innerHTML += `<tr>
            <td class="px-4 py-3 font-medium text-default">${student.name}</td>
            <td><input type="number" value="${sHealth.height || ''}" onchange="updateHealthData(${student.id}, 'height', this.value)"></td>
            <td><input type="number" value="${sHealth.weight || ''}" onchange="updateHealthData(${student.id}, 'weight', this.value)"></td>
            <td><input type="text" value="${sHealth.history || ''}" onchange="updateHealthData(${student.id}, 'history', this.value)"></td>
        </tr>`;
    });
}

function updateHealthData(studentId, field, value) {
    const student = students.find(s => s.id === studentId);
    if (!student) return;
    if (!student.health) student.health = {};
    student.health[field] = value;
}

function saveAllHealthData() {
    saveData();
    showAlert('success', 'Tersimpan!', 'Data kesehatan berhasil disimpan.');
}

// Records (Behavior) Management
function showAddRecordModal(type) {
    currentRecordType = type;
    document.getElementById('recordModalTitle').textContent = type === 'achievement' ? 'Tambah Reward / Prestasi' : 'Tambah Pelanggaran';
    document.getElementById('recordPoints').placeholder = type === 'achievement' ? 'Poin Reward' : 'Poin Pelanggaran';
    const select = document.getElementById('recordStudent');
    select.innerHTML = '<option value="">Pilih Siswa</option>';
    students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => { select.innerHTML += `<option value="${student.id}">${student.name}</option>`; });
    document.getElementById('addRecordForm').reset();
    openModal('addRecordModal');
}

function handleAddRecord(e) {
    e.preventDefault();
    const record = { id: Date.now(), studentId: parseInt(document.getElementById('recordStudent').value), title: document.getElementById('recordTitle').value, description: document.getElementById('recordDescription').value, date: document.getElementById('recordDate').value, points: parseInt(document.getElementById('recordPoints').value) || 0, type: currentRecordType };
    if (currentRecordType === 'achievement') achievements.push(record); else violations.push(record);
    saveData();
    loadRecords();
    closeModal('addRecordModal');
    showAlert('success', 'Sukses!', 'Catatan baru berhasil ditambahkan.');
}

function loadRecords() {
    const achievementsContainer = document.getElementById('achievementsList');
    achievementsContainer.innerHTML = '';
    achievements.sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(a => achievementsContainer.innerHTML += createRecordCard(a, 'achievement'));
    const violationsContainer = document.getElementById('violationsList');
    violationsContainer.innerHTML = '';
    violations.sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(v => violationsContainer.innerHTML += createRecordCard(v, 'violation'));
}

function createRecordCard(record, type) {
    const student = students.find(s => s.id === record.studentId);
    const colors = type === 'achievement' ? { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-800 dark:text-green-300' } : { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-800 dark:text-red-300' };
    return `<div class="p-4 border border-default rounded-lg ${colors.bg}"><div class="flex justify-between items-start"><div class="flex-1"><h4 class="font-semibold ${colors.text}">${record.title} <span class="text-sm font-normal">(${record.points} Poin)</span></h4><p class="text-sm text-muted">${student ? student.name : 'Siswa Dihapus'}</p><p class="text-sm text-default">${record.description}</p><p class="text-xs text-gray-400 dark:text-gray-500">${new Date(record.date).toLocaleDateString('id-ID')}</p></div><button onclick="deleteRecord('${type}', ${record.id})" class="text-red-500 hover:text-red-700 ml-4">🗑️</button></div></div>`;
}

function deleteRecord(type, id) {
    showConfirm('warning', 'Hapus Catatan?', 'Anda yakin ingin menghapus catatan ini?', () => {
        if (type === 'achievement') achievements = achievements.filter(a => a.id !== id); else violations = violations.filter(v => v.id !== id);
        saveData();
        loadRecords();
        showAlert('success', 'Dihapus!', 'Catatan telah dihapus.');
    });
}

// Work Plan Management
function handleAddWorkPlan(e) {
    e.preventDefault();
    const taskInput = document.getElementById('workPlanTask');
    const timelineInput = document.getElementById('workPlanTimeline');
    const task = taskInput.value.trim();
    const timeline = timelineInput.value.trim();

    if (task && timeline) {
        workPlan.push({
            id: Date.now(),
            task: task,
            timeline: timeline,
            completed: false
        });
        saveData();
        loadWorkPlan();
        taskInput.value = '';
        timelineInput.value = '';
    }
}

function deleteWorkPlanItem(id) {
    showConfirm('warning', 'Hapus Program?', 'Anda yakin ingin menghapus program kerja ini?', () => {
        workPlan = workPlan.filter(item => item.id !== id);
        saveData();
        loadWorkPlan();
    });
}

function loadWorkPlan() {
    const container = document.getElementById('workPlanContainer');
    container.innerHTML = '';
    if (workPlan.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Belum ada program kerja yang ditambahkan.</p>';
        return;
    }
    workPlan.forEach(item => {
        const checked = item.completed ? 'checked' : '';
        const labelClass = item.completed ? 'line-through text-muted' : '';
        const itemHtml = `
            <div class="flex items-center justify-between p-3 bg-card border border-default rounded-lg">
                <div class="flex items-center flex-grow">
                    <input type="checkbox" id="task-${item.id}" ${checked} onchange="toggleWorkPlanStatus(${item.id})" class="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500">
                    <label for="task-${item.id}" class="ml-3 ${labelClass}">
                        <span class="font-medium text-default">${item.task}</span>
                    </label>
                </div>
                <span class="text-sm text-muted mx-4">${item.timeline}</span>
                <button onclick="deleteWorkPlanItem(${item.id})" class="text-red-500 hover:text-red-700">🗑️</button>
            </div>
        `;
        container.innerHTML += itemHtml;
    });
}

function toggleWorkPlanStatus(id) {
    const itemIndex = workPlan.findIndex(item => item.id === id);
    if (itemIndex > -1) {
        workPlan[itemIndex].completed = !workPlan[itemIndex].completed;
        saveData();
        loadWorkPlan();
    }
}

// Agenda Management
function showAddAgendaModal() { document.getElementById('addAgendaForm').reset(); document.getElementById('agendaPhotoPreview').classList.add('hidden'); openModal('addAgendaModal'); }
function handleAddAgenda(e) { e.preventDefault(); const photoFile = document.getElementById('agendaPhoto').files[0]; if (photoFile) { const reader = new FileReader(); reader.onload = (event) => saveAgenda(event.target.result); reader.readAsDataURL(photoFile); } else { saveAgenda(null); } }
function saveAgenda(photo) { agenda.push({ id: Date.now(), title: document.getElementById('agendaTitle').value, description: document.getElementById('agendaDescription').value, date: document.getElementById('agendaDate').value, time: document.getElementById('agendaTime').value, photo: photo }); saveData(); loadAgenda(); closeModal('addAgendaModal'); showAlert('success', 'Sukses!', 'Kegiatan baru berhasil ditambahkan.'); }
function loadAgenda() { const container = document.getElementById('agendaList'); container.innerHTML = ''; const sortedAgenda = [...agenda].sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`)); sortedAgenda.forEach(item => { const photoSection = item.photo ? `<div class="mt-3 mb-3"><img src="${item.photo}" class="w-full max-w-md h-48 object-cover rounded-lg border border-default cursor-pointer" onclick="showImageModal('${item.photo}')" alt="Foto Kegiatan"></div>` : ''; container.innerHTML += `<div class="p-4 border border-default rounded-lg bg-info-card"><div class="flex justify-between items-start"><div class="flex-1"><h4 class="font-semibold text-default">${item.title}</h4><p class="text-sm text-muted">${item.description}</p><p class="text-xs text-gray-500 dark:text-gray-400">📅 ${new Date(item.date).toLocaleDateString('id-ID')} ⏰ ${item.time}</p>${photoSection}</div><button onclick="deleteAgenda(${item.id})" class="text-red-500 hover:text-red-700 ml-4">🗑️</button></div></div>`; }); }
function deleteAgenda(id) { showConfirm('warning', 'Hapus Kegiatan?', 'Anda yakin ingin menghapus kegiatan ini?', () => { agenda = agenda.filter(a => a.id !== id); saveData(); loadAgenda(); showAlert('success', 'Dihapus!', 'Kegiatan telah dihapus.'); }); }

// Class & Teacher Info Management
function showClassInfoModal() {
    const selects = ['classPresidentSelect', 'classSecretarySelect', 'classTreasurerSelect'];
    const roles = { classPresidentSelect: classInfo.president, classSecretarySelect: classInfo.secretary, classTreasurerSelect: classInfo.treasurer };
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        select.innerHTML = '<option value="">Pilih Siswa</option>';
        students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => { const selected = roles[selectId] == student.id ? 'selected' : ''; select.innerHTML += `<option value="${student.id}" ${selected}>${student.name}</option>`; });
    });
    openModal('classInfoModal');
}
function handleSaveClassInfo(e) {
    e.preventDefault();
    classInfo.president = parseInt(document.getElementById('classPresidentSelect').value) || null;
    classInfo.secretary = parseInt(document.getElementById('classSecretarySelect').value) || null;
    classInfo.treasurer = parseInt(document.getElementById('classTreasurerSelect').value) || null;
    students.forEach(student => { 
        student.position = ''; 
        if (student.id === classInfo.president) student.position = 'ketua'; 
        if (student.id === classInfo.secretary) student.position = 'sekretaris'; 
        if (student.id === classInfo.treasurer) student.position = 'bendahara'; 
    });
    saveData();
    loadClassInfo();
    closeModal('classInfoModal');
    showAlert('success', 'Sukses!', 'Informasi kelas berhasil diperbarui.');
}
function loadClassInfo() {
    document.getElementById('teacherName').textContent = teacherInfo.name || '-';
    const president = students.find(s => s.id === classInfo.president);
    const secretary = students.find(s => s.id === classInfo.secretary);
    const treasurer = students.find(s => s.id === classInfo.treasurer);
    document.getElementById('classPresident').textContent = president ? president.name : '-';
    document.getElementById('classSecretary').textContent = secretary ? secretary.name : '-';
    document.getElementById('classTreasurer').textContent = treasurer ? treasurer.name : '-';
}
function handleSaveSettings(e) {
    e.preventDefault();
    teacherInfo = { name: document.getElementById('teacherFullName').value, nip: document.getElementById('teacherNip').value, rank: document.getElementById('teacherRank').value, position: document.getElementById('teacherPosition').value, workUnit: document.getElementById('teacherWorkUnit').value, };
    saveData();
    loadClassInfo();
    showAlert('success', 'Sukses!', 'Biodata wali kelas berhasil disimpan.');
}
function loadSettings() {
    document.getElementById('teacherFullName').value = teacherInfo.name || '';
    document.getElementById('teacherNip').value = teacherInfo.nip || '';
    document.getElementById('teacherRank').value = teacherInfo.rank || '';
    document.getElementById('teacherPosition').value = teacherInfo.position || '';
    document.getElementById('teacherWorkUnit').value = teacherInfo.workUnit || '';
}

// Dashboard & Charts
function updateDashboard() {
    document.getElementById('totalStudents').textContent = students.length;
    document.getElementById('maleStudents').textContent = students.filter(s => s.gender === 'L').length;
    document.getElementById('femaleStudents').textContent = students.filter(s => s.gender === 'P').length;
    const today = document.getElementById('attendanceDate').value;
    const todayAttendanceData = attendance[today] || {};
    const presentToday = Object.values(todayAttendanceData).filter(rec => rec.status === 'hadir').length;
    const attendancePercentage = students.length > 0 ? Math.round((presentToday / students.length) * 100) : 0;
    document.getElementById('todayAttendance').textContent = `${attendancePercentage}%`;
    
    updateDashboardDetails();
    updateClassCharts();
    updateIndividualCharts();
}

function updateDashboardDetails() {
    // Attendance Details
    const attendanceContainer = document.getElementById('dashboardAttendanceDetails');
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendance[today] || {};
    const absentStudents = students.filter(s => todayAttendance[s.id] && todayAttendance[s.id].status !== 'hadir' && todayAttendance[s.id].status !== 'belum');
    
    if (absentStudents.length > 0) {
        attendanceContainer.innerHTML = absentStudents.map(s => {
            const status = todayAttendance[s.id].status;
            const color = {sakit: 'text-yellow-500', izin: 'text-blue-500', alpa: 'text-red-500'}[status];
            return `<div class="flex justify-between text-default"><span>${s.name}</span><span class="font-bold ${color}">${status.charAt(0).toUpperCase() + status.slice(1)}</span></div>`;
        }).join('');
    } else {
        attendanceContainer.innerHTML = `<p class="text-muted">Semua siswa hadir hari ini.</p>`;
    }

    // Records Details
    const recordsContainer = document.getElementById('dashboardRecordsDetails');
    const recentRecords = [...achievements, ...violations].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    if (recentRecords.length > 0) {
        recordsContainer.innerHTML = recentRecords.map(r => {
            const student = students.find(s => s.id === r.studentId);
            const isAchievement = r.type === 'achievement';
            const icon = isAchievement ? '🏆' : '⚠️';
            const color = isAchievement ? 'text-green-500' : 'text-red-500';
            return `<div class="border-l-2 ${isAchievement ? 'border-green-500' : 'border-red-500'} pl-2">
                        <p class="${color} font-semibold">${icon} ${r.title}</p>
                        <p class="text-xs text-muted">${student ? student.name : 'Siswa Dihapus'} - ${new Date(r.date).toLocaleDateString('id-ID')}</p>
                    </div>`;
        }).join('');
    } else {
        recordsContainer.innerHTML = `<p class="text-muted">Belum ada catatan perilaku.</p>`;
    }

    // Grades Details
    const gradesContainer = document.getElementById('dashboardGradesDetails');
    if (subjects.length > 0) {
        gradesContainer.innerHTML = subjects.map(sub => {
            let total = 0, count = 0;
            students.forEach(stud => {
                const score = grades[stud.id]?.[sub.id];
                if (score && !isNaN(score)) {
                    total += parseInt(score);
                    count++;
                }
            });
            const avg = count > 0 ? (total / count).toFixed(1) : 'N/A';
            return `<div class="flex justify-between text-default"><span>${sub.name}</span><span class="font-bold">${avg}</span></div>`;
        }).join('');
    } else {
        gradesContainer.innerHTML = `<p class="text-muted">Belum ada mata pelajaran.</p>`;
    }
}

function updateClassCharts() {
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#dbeafe' : '#1e3a8a';
    Chart.defaults.color = textColor;

    // Attendance
    const attendanceStats = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
    Object.values(attendance).forEach(day => Object.values(day).forEach(rec => { if(attendanceStats.hasOwnProperty(rec.status)) attendanceStats[rec.status]++; }));
    if (attendanceChart) attendanceChart.destroy();
    attendanceChart = new Chart(document.getElementById('attendanceChart').getContext('2d'), { type: 'doughnut', data: { labels: ['Hadir', 'Sakit', 'Izin', 'Alpa'], datasets: [{ data: [attendanceStats.hadir, attendanceStats.sakit, attendanceStats.izin, attendanceStats.alpa], backgroundColor: ['#10B981', '#F59E0B', '#3B82F6', '#EF4444'], borderWidth: 0 }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: textColor } } } } });
    
    // Records
    const totalRewardPoints = achievements.reduce((sum, a) => sum + a.points, 0);
    const totalViolationPoints = violations.reduce((sum, v) => sum + v.points, 0);
    if (recordsChart) recordsChart.destroy();
    recordsChart = new Chart(document.getElementById('recordsChart').getContext('2d'), { type: 'bar', data: { labels: ['Poin Reward', 'Poin Pelanggaran'], datasets: [{ data: [totalRewardPoints, totalViolationPoints], backgroundColor: ['#10B981', '#EF4444'] }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { color: textColor } }, x: { ticks: { color: textColor } } } } });

    // Grades
    const subjectAvgs = {};
    subjects.forEach(sub => {
        let total = 0;
        let count = 0;
        students.forEach(stud => {
            const score = grades[stud.id]?.[sub.id];
            if (score && !isNaN(score)) {
                total += parseInt(score);
                count++;
            }
        });
        subjectAvgs[sub.name] = count > 0 ? (total / count) : 0;
    });
    if (gradesChart) gradesChart.destroy();
    gradesChart = new Chart(document.getElementById('gradesChart').getContext('2d'), { type: 'bar', data: { labels: Object.keys(subjectAvgs), datasets: [{ label: 'Rata-rata Nilai', data: Object.values(subjectAvgs), backgroundColor: '#8B5CF6' }] }, options: { responsive: true, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { y: { ticks: { color: textColor } }, x: { ticks: { color: textColor } } } } });
}

function updateIndividualCharts() {
    const studentId = parseInt(document.getElementById('dashboardStudentSelect').value);
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#dbeafe' : '#1e3a8a';
    Chart.defaults.color = textColor;
    
    if (individualAttendanceChart) individualAttendanceChart.destroy();
    if (individualRecordsChart) individualRecordsChart.destroy();
    if (individualGradesChart) individualGradesChart.destroy();

    if (!studentId) return;

    // Individual Attendance
    const attendanceStats = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
    Object.values(attendance).forEach(day => {
        const record = day[studentId];
        if (record && attendanceStats.hasOwnProperty(record.status)) {
            attendanceStats[record.status]++;
        }
    });
    individualAttendanceChart = new Chart(document.getElementById('individualAttendanceChart').getContext('2d'), { type: 'pie', data: { labels: ['Hadir', 'Sakit', 'Izin', 'Alpa'], datasets: [{ data: [attendanceStats.hadir, attendanceStats.sakit, attendanceStats.izin, attendanceStats.alpa], backgroundColor: ['#10B981', '#F59E0B', '#3B82F6', '#EF4444'], borderWidth: 0 }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: textColor } } } } });

    // Individual Records
    const rewardPoints = achievements.filter(a => a.studentId === studentId).reduce((sum, a) => sum + a.points, 0);
    const violationPoints = violations.filter(v => v.studentId === studentId).reduce((sum, v) => sum + v.points, 0);
    individualRecordsChart = new Chart(document.getElementById('individualRecordsChart').getContext('2d'), { type: 'bar', data: { labels: ['Poin Reward', 'Poin Pelanggaran'], datasets: [{ data: [rewardPoints, violationPoints], backgroundColor: ['#10B981', '#EF4444'] }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { color: textColor } }, x: { ticks: { color: textColor } } } } });

    // Individual Grades
    const studentGrades = grades[studentId] || {};
    const gradeLabels = [];
    const gradeData = [];
    subjects.forEach(sub => {
        gradeLabels.push(sub.name);
        gradeData.push(studentGrades[sub.id] || 0);
    });
    individualGradesChart = new Chart(document.getElementById('individualGradesChart').getContext('2d'), { type: 'radar', data: { labels: gradeLabels, datasets: [{ label: 'Nilai', data: gradeData, backgroundColor: 'rgba(96, 165, 250, 0.2)', borderColor: 'rgba(96, 165, 250, 1)', pointBackgroundColor: 'rgba(96, 165, 250, 1)' }] }, options: { responsive: true, scales: { r: { beginAtZero: true, max: 100, pointLabels: { color: textColor }, ticks: { backdropColor: 'transparent', color: textColor } } } } });
}

// PDF Generation
function generateIndividualStudentReport() {
    const studentId = document.getElementById('reportStudentSelect').value;
    if (!studentId) { showAlert('warning', 'Pilih Siswa', 'Silakan pilih siswa terlebih dahulu.'); return; }
    generateMasterPDF(parseInt(studentId));
}

function generateMasterPDF(studentId = null) {
    const doc = new jsPDF();
    let finalY = 15;
    const checkPageEnd = (y) => (y > 270) ? (doc.addPage(), 20) : y;
    
    doc.setFontSize(16);
    doc.text(studentId ? 'LAPORAN PERKEMBANGAN SISWA' : 'LAPORAN KELAS', 105, finalY, { align: 'center' });
    finalY += 8;
    doc.setFontSize(12);
    doc.text(teacherInfo.workUnit || 'Unit Kerja', 105, finalY, { align: 'center' });
    finalY += 10;

    const addSection = (title, content) => {
        finalY = checkPageEnd(finalY);
        doc.setFontSize(12);
        doc.setFillColor(230, 230, 230);
        doc.rect(14, finalY, 182, 8, 'F');
        doc.setTextColor(0, 0, 0);
        doc.text(title, 16, finalY + 5.5);
        finalY += 8;
        content();
        finalY += 5;
    };

    const targetStudents = studentId ? [students.find(s => s.id === studentId)] : [...students].sort((a, b) => a.name.localeCompare(b.name));

    if (studentId) {
        const student = targetStudents[0];
        addSection('A. DATA PRIBADI SISWA', () => {
            finalY += 2;
            if (student.photo) { try { doc.addImage(student.photo, 'JPEG', 150, finalY, 35, 45); } catch(e) { console.error("Error adding image to PDF:", e); } }
            doc.autoTable({ startY: finalY, theme: 'plain', body: [
                ['Nama Lengkap', `: ${student.name}`],
                ['NIS/NISN', `: ${student.nis}`],
                ['Tempat, Tgl Lahir', `: ${student.birthPlace}, ${new Date(student.birthDate).toLocaleDateString('id-ID')}`],
                ['No. HP Siswa', `: ${student.studentPhone || '-'}`],
                ['Nama Orang Tua/Wali', `: ${student.parentName || '-'}`],
                ['Kontak Ortu/Wali', `: ${student.parentPhone}`],
                ['Alamat', `: ${student.address}`],
                ['Ekstrakurikuler', `: ${student.extracurricular || '-'}`],
            ], styles: { cellPadding: 1 }, columnStyles: { 0: { cellWidth: 40 } } });
            finalY = doc.autoTable.previous.finalY;
        });

        addSection('B. RINGKASAN POIN PERILAKU', () => {
            const totalReward = achievements.filter(a => a.studentId === studentId).reduce((sum, a) => sum + a.points, 0);
            const totalViolation = violations.filter(v => v.studentId === studentId).reduce((sum, v) => sum + v.points, 0);
            const finalScore = totalReward - totalViolation;
            doc.autoTable({ startY: finalY, theme: 'grid', body: [
                ['Total Poin Reward', `${totalReward}`],
                ['Total Poin Pelanggaran', `${totalViolation}`],
                ['Poin Akhir', `${finalScore}`],
            ], styles: { cellPadding: 2, fontStyle: 'bold' } });
            finalY = doc.autoTable.previous.finalY;
        });

    } else {
        addSection('A. DATA WALI KELAS', () => {
            finalY += 2;
            doc.autoTable({ startY: finalY, theme: 'plain', body: [
                ['Nama', `: ${teacherInfo.name || ''}`], ['NIP/ID', `: ${teacherInfo.nip || ''}`],
                ['Pangkat/Gol', `: ${teacherInfo.rank || ''}`], ['Jabatan', `: ${teacherInfo.position || ''}`],
            ], styles: { cellPadding: 1 }, columnStyles: { 0: { cellWidth: 40 } } });
            finalY = doc.autoTable.previous.finalY;
        });
    }

    addSection('C. REKAP KEHADIRAN', () => {
        const head = [['No', 'Nama Siswa', 'H', 'S', 'I', 'A', 'Catatan']];
        const body = targetStudents.map((s, i) => {
            const stats = { hadir: 0, sakit: 0, izin: 0, alpa: 0, notes: [] };
            Object.values(attendance).forEach(day => {
                const rec = day[s.id];
                if (rec) {
                    if (stats.hasOwnProperty(rec.status)) stats[rec.status]++;
                    if (rec.notes) stats.notes.push(rec.notes);
                }
            });
            return [i + 1, s.name, stats.hadir, stats.sakit, stats.izin, stats.alpa, stats.notes.join(', ')];
        });
        doc.autoTable({ startY: finalY, head, body });
        finalY = doc.autoTable.previous.finalY;
    });

    addSection('D. REKAP NILAI AKADEMIK', () => {
        const sortedSubjects = [...subjects].sort((a,b) => a.name.localeCompare(b.name));
        const head = [['No', 'Nama Siswa', ...sortedSubjects.map(s => s.name), 'Rata-rata']];
        const body = targetStudents.map((s, i) => {
            let total = 0, count = 0;
            const studentGrades = sortedSubjects.map(sub => {
                const score = grades[s.id]?.[sub.id] || '-';
                if (score !== '-' && !isNaN(score)) { total += parseInt(score); count++; }
                return score;
            });
            const avg = count > 0 ? (total / count).toFixed(2) : '-';
            return [i + 1, s.name, ...studentGrades, avg];
        });
        doc.autoTable({ startY: finalY, head, body });
        finalY = doc.autoTable.previous.finalY;
    });

    addSection('E. CATATAN PERILAKU & KEDISIPLINAN', () => {
        const ach = achievements.filter(a => !studentId || a.studentId === studentId);
        const vio = violations.filter(v => !studentId || v.studentId === studentId);
        if (ach.length > 0) { doc.text('Reward / Prestasi:', 16, finalY += 5); doc.autoTable({ startY: finalY += 2, head: [['Tanggal', 'Nama Siswa', 'Keterangan', 'Poin']], body: ach.map(a => [new Date(a.date).toLocaleDateString('id-ID'), students.find(s=>s.id===a.studentId)?.name, a.title, a.points]), theme: 'striped' }); finalY = doc.autoTable.previous.finalY + 5; }
        if (vio.length > 0) { doc.text('Pelanggaran Tata Tertib:', 16, finalY += 5); doc.autoTable({ startY: finalY += 2, head: [['Tanggal', 'Nama Siswa', 'Pelanggaran', 'Poin']], body: vio.map(v => [new Date(v.date).toLocaleDateString('id-ID'), students.find(s=>s.id===v.studentId)?.name, v.title, v.points]), theme: 'striped' }); finalY = doc.autoTable.previous.finalY; }
        if (ach.length === 0 && vio.length === 0) { doc.text('Tidak ada catatan.', 16, finalY += 5); finalY += 5; }
    });

    addSection('F. DATA KESEHATAN SISWA', () => {
        const head = [['No', 'Nama Siswa', 'Tinggi (cm)', 'Berat (kg)', 'Riwayat Penyakit']];
        const body = targetStudents.map((s, i) => [i + 1, s.name, s.health?.height || '-', s.health?.weight || '-', s.health?.history || '-']);
        doc.autoTable({ startY: finalY, head, body });
        finalY = doc.autoTable.previous.finalY;
    });
    
    if (!studentId) {
        addSection('G. DOKUMENTASI KEGIATAN KELAS', () => {
            const head = [['Tanggal', 'Kegiatan', 'Deskripsi']];
            const body = agenda.map(a => [new Date(a.date).toLocaleDateString('id-ID'), a.title, a.description]);
            doc.autoTable({ startY: finalY, head, body });
            finalY = doc.autoTable.previous.finalY;
        });
    }

    addSection('H. CATATAN KHUSUS WALI KELAS', () => {
        if (studentId) {
            const student = targetStudents[0];
            doc.text(student.specialNotes || 'Tidak ada catatan khusus.', 16, finalY + 5, { maxWidth: 178 });
            finalY += 15;
        } else {
            const head = [['Nama Siswa', 'Catatan']];
            const body = targetStudents.filter(s => s.specialNotes).map(s => [s.name, s.specialNotes]);
            if (body.length > 0) { doc.autoTable({ startY: finalY, head, body }); finalY = doc.autoTable.previous.finalY; } else { doc.text('Tidak ada catatan khusus.', 16, finalY += 5); finalY += 5; }
        }
    });

    finalY = checkPageEnd(finalY + 20);
    const today = new Date();
    const formattedDate = today.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.text(`Dicetak pada: ${formattedDate}`, 105, finalY, { align: 'center' });
    finalY += 25;
    doc.text('Wali Kelas,', 150, finalY);
    finalY += 25;
    doc.text(teacherInfo.name || '(Nama Wali Kelas)', 150, finalY);
    doc.text(`NIP. ${teacherInfo.nip || '(NIP Wali Kelas)'}`, 150, finalY + 5);

    const fileName = studentId ? `laporan_${students.find(s=>s.id===studentId).name.replace(/\s/g, '_')}.pdf` : `laporan_kelas.pdf`;
    doc.save(fileName);
}

// Backup & Restore & Reset
function backupData() {
    try {
        const data = { students, attendance, achievements, violations, agenda, subjects, grades, classInfo, teacherInfo, workPlan, piketSchedule, timestamp: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `backup_sim_wali_kelas_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showAlert('success', 'Ekspor Berhasil', 'Data telah diunduh sebagai file JSON.');
    } catch (error) {
        showAlert('error', 'Ekspor Gagal', 'Terjadi kesalahan saat membuat file backup.');
        console.error("Backup error:", error);
    }
}

function restoreData() {
    const input = document.getElementById('fileInput');
    if (!input.files || input.files.length === 0) {
        showAlert('warning', 'Pilih File', 'Silakan pilih file backup (.json) terlebih dahulu.');
        return;
    }
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            if (!data.students || !data.timestamp) {
                throw new Error("Format file tidak valid.");
            }
            showConfirm('warning', 'Impor Data?', 'Data saat ini akan ditimpa dengan data dari file. Yakin?', () => {
                Object.assign(window, { students: [], attendance: {}, achievements: [], violations: [], agenda: [], subjects: [], grades: {}, classInfo: {}, teacherInfo: {}, workPlan: [], piketSchedule: {} });
                Object.assign(window, data);
                saveData();
                location.reload(); 
            });
        } catch (error) { showAlert('error', 'Gagal Impor', 'File backup tidak valid atau rusak. ' + error.message); }
    };
    reader.readAsText(file);
    input.value = ''; 
}

function resetAllData() {
    showConfirm('error', 'Reset Semua Data Aplikasi?', 'ANDA YAKIN? Semua data (siswa, nilai, absensi, dll) akan dihapus permanen dan aplikasi akan kembali ke data awal. Tindakan ini tidak dapat dibatalkan.', () => {
        localStorage.clear();
        location.reload();
    });
}

function resetAttendanceData() {
    showConfirm('error', 'Reset Data Absensi?', 'ANDA YAKIN? Semua data absensi akan dihapus permanen.', () => {
        attendance = {};
        saveData();
        showTab('attendance', document.querySelector('button[onclick*="attendance"]'));
        showAlert('success', 'Berhasil!', 'Data absensi telah direset.');
    });
}

function resetGradesData() {
    showConfirm('error', 'Reset Data Nilai?', 'ANDA YAKIN? Semua data nilai akan dihapus permanen.', () => {
        grades = {};
        saveData();
        showTab('grades', document.querySelector('button[onclick*="grades"]'));
        showAlert('success', 'Berhasil!', 'Data nilai telah direset.');
    });
}

// Utility Functions
function saveData() {
    try {
        localStorage.setItem('students', JSON.stringify(students));
        localStorage.setItem('attendance', JSON.stringify(attendance));
        localStorage.setItem('achievements', JSON.stringify(achievements));
        localStorage.setItem('violations', JSON.stringify(violations));
        localStorage.setItem('agenda', JSON.stringify(agenda));
        localStorage.setItem('subjects', JSON.stringify(subjects));
        localStorage.setItem('grades', JSON.stringify(grades));
        localStorage.setItem('classInfo', JSON.stringify(classInfo));
        localStorage.setItem('teacherInfo', JSON.stringify(teacherInfo));
        localStorage.setItem('workPlan', JSON.stringify(workPlan));
        localStorage.setItem('piketSchedule', JSON.stringify(piketSchedule));
    } catch (e) {
        if (e.name === 'QuotaExceededError') {
            showAlert('error', 'Penyimpanan Penuh!', 'Gagal menyimpan data karena penyimpanan browser penuh. Ini mungkin disebabkan oleh terlalu banyak foto. Coba ekspor data, lalu reset aplikasi.');
        } else {
            showAlert('error', 'Gagal Menyimpan', 'Terjadi kesalahan saat menyimpan data.');
        }
        console.error("Save data error:", e);
    }
}

function openModal(modalId) { document.getElementById(modalId).classList.remove('hidden'); }
function closeModal(modalId) { document.getElementById(modalId).classList.add('hidden'); }
function showImageModal(imageSrc) { document.getElementById('modalImage').src = imageSrc; openModal('imageModal'); }
function previewPhoto(input, imgId, previewId) { const file = input.files[0]; if (file) { const reader = new FileReader(); reader.onload = (e) => { document.getElementById(imgId).src = e.target.result; document.getElementById(previewId).classList.remove('hidden'); }; reader.readAsDataURL(file); } }
function populateIndividualStudentSelect() { const select = document.getElementById('individualStudentSelect'); select.innerHTML = '<option value="">Pilih Siswa</option>'; students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => { select.innerHTML += `<option value="${student.id}">${student.name}</option>`; }); }
function populateReportStudentSelect() { const select = document.getElementById('reportStudentSelect'); select.innerHTML = '<option value="">Pilih Siswa</option>'; students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => { select.innerHTML += `<option value="${student.id}">${student.name}</option>`; }); }
function populateDashboardStudentSelect() { const select = document.getElementById('dashboardStudentSelect'); select.innerHTML = '<option value="">Pilih Siswa</option>'; students.sort((a, b) => a.name.localeCompare(b.name)).forEach(student => { select.innerHTML += `<option value="${student.id}">${student.name}</option>`; }); }

function showAlert(type, title, message) {
    const modal = document.getElementById('customAlertModal');
    const iconMap = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    document.getElementById('customAlertIcon').textContent = iconMap[type] || 'ℹ️';
    document.getElementById('customAlertTitle').textContent = title;
    document.getElementById('customAlertMessage').textContent = message;
    document.getElementById('customAlertButtons').innerHTML = `<button onclick="closeModal('customAlertModal')" class="btn-primary px-6 py-2 rounded-lg">OK</button>`;
    openModal('customAlertModal');
}

function showConfirm(type, title, message, onConfirm) {
    const modal = document.getElementById('customAlertModal');
    const iconMap = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const colorMap = { error: 'bg-red-600 hover:bg-red-700', warning: 'bg-yellow-500 hover:bg-yellow-600', info: 'bg-blue-500 hover:bg-blue-600', success: 'bg-green-500 hover:bg-green-600' };
    document.getElementById('customAlertIcon').textContent = iconMap[type] || 'ℹ️';
    document.getElementById('customAlertTitle').textContent = title;
    document.getElementById('customAlertMessage').textContent = message;
    document.getElementById('customAlertButtons').innerHTML = `<button id="confirmBtn" class="${colorMap[type] || 'bg-green-500'} text-white px-6 py-2 rounded-lg">Ya, Lanjutkan</button><button onclick="closeModal('customAlertModal')" class="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg">Batal</button>`;
    openModal('customAlertModal');
    document.getElementById('confirmBtn').onclick = () => { closeModal('customAlertModal'); onConfirm(); };
}

function addSampleData() {
    students = [
        { id: 1001, nis: '2324.10.1235', name: 'Aji Santoso', gender: 'L' },
        { id: 1002, nis: '2324.10.1236', name: 'Ardiansyah', gender: 'L' },
        { id: 1003, nis: '2324.10.1237', name: 'Ariel Apriado', gender: 'L' },
        { id: 1004, nis: '2324.10.1238', name: 'Arif Rohman', gender: 'L' },
        { id: 1005, nis: '2324.10.1239', name: 'Aril Dimas Saputra', gender: 'L' },
        { id: 1006, nis: '2324.10.1240', name: 'Azril Apandi', gender: 'L' },
        { id: 1007, nis: '2324.10.1241', name: 'Bunga Lestari', gender: 'P' },
        { id: 1008, nis: '2324.10.1242', name: 'Deiz Herlangga', gender: 'L' },
        { id: 1009, nis: '2324.10.1243', name: 'Devin Andrea', gender: 'L' },
        { id: 1010, nis: '2425.11.1489', name: 'Dhyara El-Qolbi Ismatullah', gender: 'L' },
        { id: 1011, nis: '2324.10.1244', name: 'Eka Armawiria', gender: 'P' },
        { id: 1012, nis: '2324.10.1245', name: 'Eka Zilvia', gender: 'P' },
        { id: 1013, nis: '2324.10.1246', name: 'Elfani Ajeng Lutfiah', gender: 'P' },
        { id: 1014, nis: '2324.10.1247', name: 'Eneng Sarah', gender: 'P' },
        { id: 1015, nis: '2324.10.1248', name: 'Hergi Eka Putra Juniansyah', gender: 'L' },
        { id: 1016, nis: '2324.10.1249', name: 'Jesicka', gender: 'P' },
        { id: 1017, nis: '2324.10.1250', name: 'M Ziehad Alfazri', gender: 'L' },
        { id: 1018, nis: '2324.10.1251', name: 'M. Aris Nawawi', gender: 'L' },
        { id: 1019, nis: '2324.10.1252', name: 'Nurul Hikmah', gender: 'P' },
        { id: 1020, nis: '2324.10.1286', name: 'Piki', gender: 'L' },
        { id: 1021, nis: '2324.10.1253', name: 'Putra M.Saepul Hanan', gender: 'L' },
        { id: 1022, nis: '2324.10.1254', name: 'Putri Indah Lestari', gender: 'P' },
        { id: 1023, nis: '2324.10.1255', name: 'Rafi', gender: 'L' },
        { id: 1024, nis: '2324.10.1256', name: 'Ragil Maulana', gender: 'L' },
        { id: 1025, nis: '2324.10.1257', name: 'Rahman', gender: 'L' },
        { id: 1026, nis: '2324.10.1258', name: 'Rahmawati', gender: 'P' },
        { id: 1027, nis: '2324.10.1259', name: 'Rapsan Sahid', gender: 'L' },
        { id: 1028, nis: '2324.10.1227', name: 'Rayan Ramadhani', gender: 'L' },
        { id: 1029, nis: '2324.10.1260', name: 'Salwa Febriyanti', gender: 'P' },
        { id: 1030, nis: '2324.10.1261', name: 'Sindi Aulia', gender: 'P' },
        { id: 1031, nis: '2324.10.1262', name: 'Siti Lestari', gender: 'P' },
        { id: 1032, nis: '2324.10.1263', name: 'Zenal Arif', gender: 'L' }
    ].map(s => ({
        ...s,
        birthPlace: 'Contoh', birthDate: '2008-01-01', studentPhone: '08123456789', parentName: 'Orang Tua Contoh', parentPhone: '08987654321', address: 'Jl. Contoh No. 1', extracurricular: 'Pramuka', photo: null, position: '', health: { height: '', weight: '', history: '' }, specialNotes: ''
    }));

    classInfo = { president: null, secretary: null, treasurer: null };
    teacherInfo = { name: 'D. Ervan Fauzan, S.Sos, Gr.', nip: '198801012022211001', rank: 'Penata Muda Tk. I, III/b', position: 'Guru Ahli Pertama', workUnit: 'UPTD SMPN 1 CONTOH' };
    attendance = {};
    subjects = [{id: 1, name: 'Matematika'}, {id: 2, name: 'B. Indonesia'}, {id: 3, name: 'IPA'}, {id: 4, name: 'IPS'}];
    grades = {};
    achievements = [];
    violations = [];
    agenda = [];
    saveData();
}

function addSampleWorkPlan() {
    workPlan = [
        { id: 1, task: 'Menyusun dan Menetapkan Pengurus Kelas', timeline: 'Juli', completed: false },
        { id: 2, task: 'Membuat dan Mengisi Papan Absensi Kelas', timeline: 'Juli', completed: false },
        { id: 3, task: 'Membuat Jadwal Piket Kebersihan Kelas', timeline: 'Juli', completed: false },
        { id: 4, task: 'Mengisi Buku Jurnal Kelas', timeline: 'Setiap Hari', completed: false },
        { id: 5, task: 'Pembinaan dan Bimbingan Siswa', timeline: 'Berkala', completed: false },
        { id: 6, task: 'Kunjungan Rumah (Home Visit)', timeline: 'Insidental', completed: false },
        { id: 7, task: 'Mengisi dan Membagikan Rapor Siswa', timeline: 'Semesteran', completed: false },
    ];
    saveData();
}
