/**
 * tracking-app.js
 * Menggunakan Vue 2.
 * Integrasi data dari uploaded file kalau tersedia (global `app`).
 */

(function(){
  const fallback = {
    pengirimanList: [
      { kode: "REG", nama: "Reguler (3-5 hari)" },
      { kode: "EXP", nama: "Ekspres (1-2 hari)" }
    ],
    paket: [
      { kode: "PAKET-UT-001", nama: "PAKET IPS Dasar", isi: ["EKMA4116","EKMA4115"], harga: 120000 },
      { kode: "PAKET-UT-002", nama: "PAKET IPA Dasar", isi: ["BIOL4201","FISIP4001"], harga: 140000 }
    ],
    tracking: {
      "DO2025-0001": {
        nim: "123456789",
        nama: "Rina Wulandari",
        status: "Dalam Perjalanan",
        ekspedisi: "Reguler (3-5 hari)",
        tanggalKirim: "2025-08-25",
        paket: "PAKET-UT-001",
        total: 120000,
        perjalanan: [
          { waktu: "2025-08-25 10:12:20", keterangan: "Penerimaan di Loket: TANGSEL" },
          { waktu: "2025-08-25 14:07:56", keterangan: "Tiba di Hub: JAKSEL" },
          { waktu: "2025-08-26 08:44:01", keterangan: "Diteruskan ke Kantor Tujuan" }
        ]
      }
    }
  };

  // try read uploaded
  let source = null;
  try {
    if(window && window.app && window.app.$data){
      const d = window.app.$data;
      source = {
        pengirimanList: d.pengirimanList || fallback.pengirimanList,
        paket: d.paket || fallback.paket,
        tracking: d.tracking ? JSON.parse(JSON.stringify(d.tracking)) : JSON.parse(JSON.stringify(fallback.tracking))
      };
    }
  } catch(e){
    source = null;
  }
  if(!source) source = fallback;

  new Vue({
    el: '#tracking-app',
    data: {
      pengirimanList: source.pengirimanList,
      paket: source.paket,
      tracking: source.tracking,

      form: { nim:'', nama:'', ekspedisi: source.pengirimanList[0] ? source.pengirimanList[0].nama : '', paketKode:'', tanggalKirim: '' },
      formErrors: '',
      filterStatus: '',
      detailKey: null
    },
    computed: {
      selectedPaket(){
        return this.paket.find(p => p.kode === this.form.paketKode) || null;
      },
      nextDONumber(){
        // compute next DO number based on keys present
        const keys = Object.keys(this.tracking).filter(k => k.startsWith('DO'));
        if(keys.length === 0){
          const year = new Date().getFullYear();
          return `DO${year}-001`;
        }
        // find max sequence for the current year
        const year = new Date().getFullYear();
        const seqs = keys.map(k => {
          const m = k.match(/DO(\d+)-0*([0-9]+)/);
          if(!m) return null;
          return { year: parseInt(m[1]), seq: parseInt(m[2]) };
        }).filter(Boolean).filter(x => x.year === year);
        let nextSeq = 1;
        if(seqs.length>0){
          nextSeq = Math.max(...seqs.map(s=>s.seq)) + 1;
        }
        return `DO${year}-${String(nextSeq).padStart(3,'0')}`;
      },
      filteredTrackingList(){
        return Object.keys(this.tracking).filter(k => {
          if(!this.filterStatus) return true;
          return this.tracking[k].status === this.filterStatus;
        }).map(k => this.tracking[k] ? k : null).filter(Boolean);
      }
    },
    methods:{
      formatRupiah(v){
        if(!v && v!==0) return '-';
        return 'Rp ' + v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      },
      addDO(){
        this.formErrors = '';
        if(!this.form.nim || !this.form.nama || !this.form.paketKode){ this.formErrors = 'NIM, Nama dan Paket wajib diisi.'; return; }
        const key = this.nextDONumber;
        const paket = this.paket.find(p=>p.kode===this.form.paketKode);
        const total = paket ? paket.harga : 0;
        this.$set(this.tracking, key, {
          nim: this.form.nim,
          nama: this.form.nama,
          status: 'Dalam Perjalanan',
          ekspedisi: this.form.ekspedisi,
          tanggalKirim: this.form.tanggalKirim || new Date().toISOString().slice(0,10),
          paket: this.form.paketKode,
          total: total,
          perjalanan: [
            { waktu: new Date().toISOString().replace('T',' ').slice(0,19), keterangan: 'Order dibuat' }
          ]
        });
        this.clearForm();
      },
      clearForm(){
        this.form = { nim:'', nama:'', ekspedisi: this.pengirimanList[0] ? this.pengirimanList[0].nama : '', paketKode:'', tanggalKirim: '' };
        this.formErrors = '';
      },
      viewDetail(key){
        this.detailKey = key;
      },
      addTravelEvent(key){
        if(!this.tracking[key]) return;
        const now = new Date();
        const waktu = now.toISOString().replace('T',' ').slice(0,19);
        const ket = prompt('Isi keterangan event perjalanan (mis: Tiba di Hub X):','Update lokasi');
        if(ket){
          this.tracking[key].perjalanan.push({ waktu: waktu, keterangan: ket });
          // optionally update status if user types 'Delivered' or 'Selesai'
          if(/selesai|delivered|diterima/i.test(ket)){
            this.tracking[key].status = 'Selesai';
          }
        }
      }
    },
    watch: {
      'form.paketKode'(nv){
        // nothing heavy but can be used to auto-set something
        if(nv && this.selectedPaket){
          // auto set tanggal jika kosong
          if(!this.form.tanggalKirim) this.form.tanggalKirim = new Date().toISOString().slice(0,10);
        }
      },
      // watcher 2: when tracking object changes, persist to console (stub for persistence)
      tracking: {
        handler(newVal){
          // contoh side-effect: log ringkasan (di real app -> simpan ke server/localStorage)
          console.log('tracking.updated', Object.keys(newVal).length);
        },
        deep: true
      }
    }
  });

})();