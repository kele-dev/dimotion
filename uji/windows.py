# Uji di Windows sungguhan (dijalankan GitHub Actions): pasang lewat "Pasang dimotion.bat" seperti orang biasa,
# buka lewat pintasan, buat satu video, lalu perbarui sendiri dari rilis. Tanpa kunci Gemini.
import glob, json, os, re, shutil, subprocess, sys, threading, time, urllib.request
from winpty import PtyProcess

ZIP, BUKTI = sys.argv[1], os.path.abspath(sys.argv[2]); os.makedirs(BUKTI, exist_ok=True)
LOKAL, RUMAH = os.environ['LOCALAPPDATA'], os.environ['USERPROFILE']; APP = os.path.join(LOKAL, 'dimotion', 'aplikasi')
os.environ.pop('PSModulePath', None) # bawaan PowerShell 7 di komputer uji membingungkan PowerShell milik Windows
gagal = []
def cek(nama, ok, ket=''):
    print(('ok     ' if ok else 'GAGAL  ') + nama + ('' if ok and not ket else ' | ' + str(ket)[:600]), flush=True)
    if not ok: gagal.append(nama)
def ps(perintah):
    r = subprocess.run(['powershell', '-NoProfile', '-Command', perintah], capture_output=True, text=True, errors='replace'); return (r.stdout + r.stderr).strip()
def minta(jalan, badan=None, cara=None):
    q = urllib.request.Request('http://127.0.0.1:4173/api/' + jalan, method=cara or ('GET' if badan is None else 'POST'), headers={'x-studio': '1', 'content-type': 'application/json'}, data=None if badan is None else json.dumps(badan).encode())
    try: return json.loads(urllib.request.urlopen(q, timeout=60).read())
    except urllib.error.HTTPError as e: return json.loads(e.read() or b'{}')
def tunggu(f, detik, jeda=1):
    t = time.time()
    while time.time() - t < detik:
        try:
            x = f()
            if x: return x
        except Exception: pass
        time.sleep(jeda)
    return None
def potret(nama): # gambar layar Windows, untuk melihat jendela dan pertanyaannya
    print(ps("Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $g=New-Object System.Drawing.Bitmap $b.Width,$b.Height; [System.Drawing.Graphics]::FromImage($g).CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size); $g.Save('" + os.path.join(BUKTI, nama + '.png') + "')"))
POLA = re.compile(r'\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07')
def jalankan(bat, jawab, batas=420): # jendela perintah sungguhan, dijawab sesuai pertanyaannya
    os.makedirs('C:\\uji', exist_ok=True); open('C:\\uji\\klik.cmd', 'w').write('@call "' + bat + '"\n') # seperti diklik dua kali, walau jalurnya berisi spasi
    p = PtyProcess.spawn(['cmd.exe', '/c', 'C:\\uji\\klik.cmd'], cwd=os.path.dirname(bat), dimensions=(40, 160), env=LINGKUNGAN); t = time.time(); jawab = list(jawab); isi = []
    def baca(): # dibaca terpisah, karena pembacaannya bisa menunggu selamanya sesudah jendelanya ditutup
        try:
            while True: isi.append(p.read(4096))
        except Exception: pass
    threading.Thread(target=baca, daemon=True).start(); lihat = 0
    while p.isalive() and time.time() - t < batas:
        time.sleep(.3); bersih = POLA.sub('', ''.join(isi))
        if jawab and jawab[0][0] in bersih[lihat:]: lihat = bersih.index(jawab[0][0], lihat) + len(jawab[0][0]); print('menjawab:', jawab[0][0], round(time.time() - t), 'detik', flush=True); time.sleep(.5); p.write(jawab.pop(0)[1])
    if p.isalive(): print('masih berjalan sesudah', batas, 'detik'); p.terminate(force=True)
    return POLA.sub('', ''.join(isi)), jawab

print(ps('(Get-CimInstance Win32_OperatingSystem).Caption + " " + [Environment]::OSVersion.Version + ", " + (Get-Culture).Name'))
# komputer uji sudah punya Node.js; disembunyikan supaya pemasangnya mengambil sendiri seperti di laptop baru
LINGKUNGAN = dict(os.environ); LINGKUNGAN['PATH'] = ';'.join(p for p in os.environ['PATH'].split(';') if p and not any(os.path.exists(os.path.join(p, x)) for x in ('node.exe', 'ffmpeg.exe')) and 'python' not in p.lower())
cek('Node.js bawaan disembunyikan', shutil.which('node', path=LINGKUNGAN['PATH']) is None)

unduhan = os.path.join(RUMAH, 'Downloads', 'dimotion laptop'); shutil.rmtree(unduhan, ignore_errors=True)
print(ps(f"Expand-Archive -LiteralPath '{os.path.abspath(ZIP)}' -DestinationPath '{unduhan}'")); bat = os.path.join(unduhan, 'Pasang dimotion.bat')
t0 = time.time()
teks, sisa = jalankan(bat, [('Tekan Y untuk ya', 'Y'), ('Tekan Enter untuk ya, atau ketik t', '\r'), ('Buka dimotion sekarang?', '\r'), ('any key', '\r')])
open(os.path.join(BUKTI, 'pasang.txt'), 'w', encoding='utf8').write(teks); print(teks[-3000:])
cek('pemasang selesai, semua pertanyaannya terjawab', not sisa and 'Selesai.' in teks, sisa); print('lama pemasangan', round(time.time() - t0), 'detik')
NODE = os.path.join(LOKAL, 'dimotion', 'node', 'node.exe')
if not os.path.exists(NODE): cek('Node.js diambil', False, os.listdir(LOKAL)); sys.exit(1)
cek('Node.js diambil dan bisa dijalankan', subprocess.run([os.path.join(LOKAL, 'dimotion', 'node', 'node.exe'), '--version'], capture_output=True, text=True).stdout.startswith('v26'))
pintas = [os.path.join(ps("[Environment]::GetFolderPath('" + d + "')"), 'dimotion.lnk') for d in ('Desktop', 'Programs')]
for p in pintas: cek('pintasan ' + p, os.path.exists(p) and ps(f"(New-Object -ComObject WScript.Shell).CreateShortcut('{p}').TargetPath").endswith('Mulai dimotion.bat'))
s = tunggu(lambda: minta('status'), 60); cek('terbuka sendiri sesudah dipasang', bool(s and s.get('siap')), s); versi = s and s.get('app'); print('versi', versi); time.sleep(6); potret('1 sesudah dipasang')

# satu video, dengan suara mainan karena tidak ada kunci
r = minta('antrean', {'daftar': [{'naskah': '# Teras rumah, sore\nSari (senang): Bu, ini rantangnya aku kembalikan\nBu Ratmi (kaget): Loh, kok isinya surat?\nSari (bingung): Surat apa, Bu?\nNarator: Rantang itu tidak pernah benar-benar kosong'}], 'bersuara': False, 'mutu': 'standard'})
t0 = time.time(); j = tunggu(lambda: next((x for x in minta('antrean')['daftar'] if x['keadaan'] in ('selesai', 'gagal')), None), 1500, 3) or minta('antrean')
cek('video jadi', bool(j.get('hasil')) and j.get('keadaan') == 'selesai', j); print('lama membuat video', round(time.time() - t0), 'detik')
if j.get('hasil'):
    v = os.path.join(RUMAH, 'Videos', 'dimotion', j['hasil']['nama']); ff = os.path.join(LOKAL, 'dimotion', 'ffmpeg')
    ukur = subprocess.run([os.path.join(ff, 'ffprobe.exe'), '-v', 'error', '-show_entries', 'stream=codec_name,width,height', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout.split(); cek('MP4 1080x1920 dengan suara', any('1080,1920' in x for x in ukur) and any('aac' in x for x in ukur), ukur); print(ukur)
    for f in (v, v[:-4] + '.jpg', v[:-4] + '.txt'): cek('ada ' + os.path.basename(f), os.path.exists(f)); os.path.exists(f) and shutil.copy(f, BUKTI)

# ikut terbuka saat Windows menyala
minta('jadwal', {'bukaSendiri': True}); mulai = glob.glob(os.path.join(ps("[Environment]::GetFolderPath('Startup')"), '*dimotion*')); cek('berkas Startup dibuat', bool(mulai), mulai); minta('jadwal', {'bukaSendiri': False}); cek('berkas Startup dihapus', not glob.glob(os.path.join(ps("[Environment]::GetFolderPath('Startup')"), '*dimotion*')))

# pantau dari HP: menyala, alamatnya ditemukan, dan apa kata firewall
h = minta('ponsel', {'nyala': True}); time.sleep(4); potret('2 pantau dari HP'); h = minta('ponsel'); cek('Pantau dari HP menyala', bool(h.get('nyala')), h); print('alamat', bool(h.get('alamat')), 'publik', h.get('publik'), [x['nama'] for x in h.get('lain', [])])
print('firewall:', ps("Get-NetFirewallProfile | Select-Object Name,Enabled,DefaultInboundAction,NotifyOnListen | Format-Table | Out-String").strip()); print('aturan Node.js:', ps("Get-NetFirewallApplicationFilter | Where-Object { $_.Program -like '*dimotion*node.exe' } | Get-NetFirewallRule | Select-Object DisplayName,Profile,Action | Format-Table | Out-String").strip() or 'tidak ada'); print('jaringan:', ps("(Get-NetConnectionProfile).NetworkCategory"))
kode = minta('ponsel/kode', {}); cek('kode penghubung', bool(kode.get('qr')) or not h.get('alamat'), kode.get('salah')); minta('ponsel', {'nyala': False})

def tutup(): ps("Get-CimInstance Win32_Process -Filter \"name='node.exe'\" | Where-Object { $_.CommandLine -like '*dimotion.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"); ps("Get-Process cmd -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like '*dimotion*' } | Stop-Process -Force"); time.sleep(3)
tutup(); cek('tertutup', tunggu(lambda: not minta('status'), 3) is None)
os.startfile(pintas[0]); s = tunggu(lambda: minta('status'), 60); cek('terbuka lewat pintasan Desktop', bool(s and s.get('siap')), s); cek('hasil dan antrean tetap ada', any(x['keadaan'] == 'selesai' for x in minta('antrean')['daftar']))

# memperbarui sendiri dari rilis GitHub: yang terpasang dibuat mengaku versi lama
rilis = minta('pembaruan/cek', {}); print('rilis terbaru:', {k: rilis.get(k) for k in ('keadaan', 'versi', 'salah')})
if rilis.get('versi') and rilis['keadaan'] != 'gagal':
    tutup(); d = os.path.join(APP, 'data.js'); t = open(d, encoding='utf8').read(); open(d, 'w', encoding='utf8', newline='').write(re.sub(r"S\.VERSI = '[^']+'", "S.VERSI = '0.1.0'", t)); os.startfile(pintas[0]); s = tunggu(lambda: minta('status'), 60); cek('mengaku 0.1.0', s and s.get('app') == '0.1.0', s)
    r = minta('pembaruan/cek', {}); cek('versi baru ditemukan', r.get('keadaan') == 'ada', r); r = minta('pembaruan', {}); cek('versi baru dipasang', r.get('versi') == rilis['versi'], r)
    s = tunggu(lambda: (lambda x: x if x.get('app') == rilis['versi'] else None)(minta('status')), 90); cek('menyala lagi sebagai versi baru', bool(s), s); cek('video lama tetap ada', any(x['keadaan'] == 'selesai' for x in minta('antrean')['daftar'])); time.sleep(3); potret('3 sesudah diperbarui')
else: print('Belum ada rilis, pembaruan belum diuji.')
for f in glob.glob(os.path.join(RUMAH, '.dimotion', 'catatan.log')): shutil.copy(f, BUKTI)
tutup(); print('\nGAGAL: ' + ', '.join(gagal) if gagal else '\nSemua lolos.'); sys.exit(1 if gagal else 0)
