let taxChartInstance = null;
let currentTax = 0;
let currentDetails = "";

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    document.getElementById('theme-icon').innerText = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
}

function openTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(t => { t.style.display = 'none'; t.classList.remove('active'); });
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(tabName).style.display = 'block';
    document.getElementById(tabName).classList.add('active');
    if (event && event.currentTarget) event.currentTarget.classList.add('active');
    
    // Sembunyikan hasil jika buka tab wawasan
    if (tabName === 'wawasan') {
        document.getElementById('resultBox').style.display = 'none';
    }
}

function updatePlaceholder() {
    const periode = document.getElementById('periodeGaji').value;
    const input = document.getElementById('penghasilan');
    input.placeholder = (periode === 'bulan') ? "Masukkan gaji kotor per bulan..." : "Masukkan total gaji kotor setahun...";
}

function handleVehicleChange() {
    const tipe = document.getElementById('tipeKendaraan').value;
    const progContainer = document.getElementById('progContainer');
    const labelHarga = document.getElementById('labelHarga');
    if (tipe === 'pab') {
        progContainer.style.display = 'none';
        labelHarga.innerText = "Nilai Jual Alat Berat (NJAB)";
    } else {
        progContainer.style.display = 'block';
        labelHarga.innerText = "NJKB / Nilai Jual Dasar (Rp)";
    }
}

function getCleanValue(id) {
    const el = document.getElementById(id);
    return parseFloat(el.value.replace(/[^0-9]/g, '')) || 0;
}

function hitungPKB() {
    const njkb = getCleanValue('njkb');
    const tipe = document.getElementById('tipeKendaraan').value;
    const tarifProg = parseFloat(document.getElementById('progresif').value);
    if (njkb <= 0) return alert("Masukkan nilai jual!");

    let pajak = 0, notes = "";
    if (tipe === 'pab') {
        pajak = njkb * 0.002;
        notes = "<b>💡 Info:</b> Pajak Alat Berat flat 0,2%. Tanpa biaya asuransi jalan raya (SWDKLLJ).";
    } else {
        let sw = (tipe === 'motor') ? 35000 : (tipe === 'komersial' ? 163000 : 143000);
        pajak = (njkb * 1.05 * tarifProg) + sw;
        notes = `<b>💡 Info:</b> Tarif ${(tarifProg*100).toFixed(1)}% + SWDKLLJ Rp ${sw.toLocaleString('id-ID')}.`;
    }
    currentTax = pajak;
    currentDetails = notes.replace(/<[^>]*>/g, '');
    showResult("Hasil Pajak Kendaraan", pajak, njkb, notes);
}

function hitungPajak() {
    let rawInput = getCleanValue('penghasilan');
    const periode = document.getElementById('periodeGaji').value;
    const bruto = (periode === 'bulan') ? rawInput * 12 : rawInput;
    const ptkp = parseFloat(document.getElementById('statusPTKP').value);
    const jenis = document.getElementById('jenisWP').value;
    if (bruto <= 0) return alert("Masukkan nominal penghasilan!");

    let pajak = 0, tips = "", eduText = "";
    if (jenis === 'umkm') {
        pajak = Math.max(0, bruto - 500000000) * 0.005;
        tips = "💡 <b>Tips UMKM:</b> Bebas pajak untuk omzet di bawah 500jt/tahun.";
    } else if (jenis === 'badan') {
        pajak = bruto * 0.22;
        tips = "💡 <b>Tips:</b> Tarif PPh Badan adalah 22% flat.";
    } else {
        let bj = Math.min(bruto * 0.05, 6000000);
        let pkp = (bruto - bj) - ptkp;
        eduText = `• Potongan Biaya Jabatan (5%): Rp ${bj.toLocaleString('id-ID')}<br>• PTKP: Rp ${ptkp.toLocaleString('id-ID')}<br>`;
        if (pkp > 0) {
            if (pkp <= 60000000) pajak = pkp * 0.05;
            else if (pkp <= 250000000) pajak = 3000000 + ((pkp-60000000)*0.15);
            else if (pkp <= 500000000) pajak = 31500000 + ((pkp-250000000)*0.25);
            else pajak = 94000000 + ((pkp-500000000)*0.30);
        }
        tips = "💡 <b>Info:</b> Biaya jabatan otomatis diberikan pemerintah untuk pengurang pajak karyawan.";
    }
    currentTax = pajak;
    currentDetails = (eduText + tips).replace(/<[^>]*>/g, '');
    showResult("Estimasi PPh Tahunan", pajak, bruto, `<div>${eduText}</div>${tips}`);
}

function showResult(title, val, d1, note) {
    document.getElementById('resultBox').style.display = 'block';
    document.getElementById('resTitle').innerText = title;
    document.getElementById('totalPajakDisplay').innerText = "Rp " + Math.round(val).toLocaleString('id-ID');
    document.getElementById('notesText').innerHTML = note;
    renderChart(d1, val);
}

function renderChart(v1, v2) {
    const ctx = document.getElementById('taxChart').getContext('2d');
    if (taxChartInstance) taxChartInstance.destroy();
    taxChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: { labels: ['Sisa', 'Pajak'], datasets: [{ data: [v1, v2], backgroundColor: ['#4a6a7a', '#e74c3c'], borderWidth: 0 }] },
        options: { cutout: '80%', plugins: { legend: { display: false } } }
    });
}

function generatePDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("LAPORAN PAJAK - MADHAN CENTER", 20, 20);
    doc.setFontSize(12); doc.text(`Tanggal: ${new Date().toLocaleDateString('id-ID')}`, 20, 30);
    doc.line(20, 35, 190, 35);
    doc.text(`Kategori: ${document.getElementById('resTitle').innerText}`, 20, 50);
    doc.text(`Total Estimasi: Rp ${Math.round(currentTax).toLocaleString('id-ID')}`, 20, 60);
    doc.text("Detail:", 20, 80);
    const splitText = doc.splitTextToSize(currentDetails, 170);
    doc.text(splitText, 20, 90);
    doc.save("Laporan_Pajak_Madhan.pdf");
}

function showEdu() { document.getElementById('eduModal').style.display = 'flex'; }

document.addEventListener('input', e => {
    if (e.target.id === 'penghasilan' || e.target.id === 'njkb') {
        let val = e.target.value.replace(/\D/g, '');
        e.target.value = val ? 'Rp. ' + parseInt(val).toLocaleString('id-ID') : '';
    }
});

function togglePTKP() {
    const jenis = document.getElementById('jenisWP').value;
    document.getElementById('ptkpContainer').style.display = (jenis === 'karyawan') ? 'block' : 'none';
}
