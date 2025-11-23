/**
 * stok-app.js
 * Menggunakan Vue 2.
 * Mencari data dari uploaded file jika tersedia (global `app`), jika tidak gunakan fallback dataset.
 */

(function(){
  // fallback data (sama dengan yang di file upload jika perlu)
  const fallback = {
    upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
    kategoriList: ["MK Wajib", "MK Pilihan", "Praktikum", "Problem-Based"],
    paket: [
      { kode: "PAKET-UT-001", nama: "PAKET IPS Dasar", isi: ["EKMA4116","EKMA4115"], harga: 120000 },
      { kode: "PAKET-UT-002", nama: "PAKET IPA Dasar", isi: ["BIOL4201","FISIP4001"], harga: 140000 }
    ],
    stok: [
      { kode: "EKMA4116", judul: "Pengantar Manajemen", kategori: "MK Wajib", upbjj: "Jakarta", lokasiRak: "R1-A3", harga: 65000, qty: 28, safety: 20, catatanHTML: "<em>Edisi 2024, cetak ulang</em>" },
      { kode: "EKMA4115", judul: "Pengantar Akuntansi", kategori: "MK Wajib", upbjj: "Jakarta", lokasiRak: "R1-A4", harga: 60000, qty: 7, safety: 15, catatanHTML: "<strong>Cover baru</strong>" },
      { kode: "BIOL4201", judul: "Biologi Umum (Praktikum)", kategori: "Praktikum", upbjj: "Surabaya", lokasiRak: "R3-B2", harga: 80000, qty: 12, safety: 10, catatanHTML: "Butuh <u>pendingin</u> untuk kit basah" },
      { kode: "FISIP4001", judul: "Dasar-Dasar Sosiologi", kategori: "MK Pilihan", upbjj: "Makassar", lokasiRak: "R2-C1", harga: 55000, qty: 2, safety: 8, catatanHTML: "Stok <i>menipis</i>, prioritaskan reorder" }
    ]
  };

  // Try to read data from global uploaded app instance if available
  let sourceData = null;
  try {
    if (window && window.app && window.app.$data) {
      // prefer data from uploaded file if exists
      sourceData = {
        upbjjList: window.app.$data.upbjjList || fallback.upbjjList,
        kategoriList: window.app.$data.kategoriList || fallback.kategoriList,
        paket: window.app.$data.paket || fallback.paket,
        stok: window.app.$data.stok ? JSON.parse(JSON.stringify(window.app.$data.stok)) : JSON.parse(JSON.stringify(fallback.stok))
      };
    }
  } catch(e){
    sourceData = null;
  }
  if(!sourceData) sourceData = fallback;

  new Vue({
    el: '#stok-app',
    data: {
      upbjjList: sourceData.upbjjList,
      kategoriList: sourceData.kategoriList,
      paket: sourceData.paket,
      stok: sourceData.stok,

      filter: {
        upbjj: '',
        kategori: '',
        status: '',
        showBelowSafety: false,
        showZero: false
      },

      sort: { by: '', dir: 'asc' },

      form: { kode:'', judul:'', kategori: sourceData.kategoriList[0]||'', upbjj: sourceData.upbjjList[0]||'', lokasiRak:'', harga:0, qty:0, safety:0, catatanHTML:'' },
      editIndex: null,
      formErrors: ''
    },
    computed: {
      filteredAndSorted(){
        let list = this.stok.slice();

        // filter upbjj
        if(this.filter.upbjj) list = list.filter(i => i.upbjj === this.filter.upbjj);

        // dependent kategori filter (only active when upbjj selected in UI)
        if(this.filter.kategori) list = list.filter(i => i.kategori === this.filter.kategori);

        // status filter
        if(this.filter.status){
          list = list.filter(i => {
            const st = this.computeStatus(i);
            return st === this.filter.status;
          });
        }

        // below safety
        if(this.filter.showBelowSafety) list = list.filter(i => i.qty < i.safety && i.qty > 0);

        // zero
        if(this.filter.showZero) list = list.filter(i => i.qty === 0);

        // sort
        if(this.sort.by){
          const by = this.sort.by;
          list.sort((a,b) => {
            let A = a[by], B = b[by];
            if(typeof A === 'string') A = A.toLowerCase();
            if(typeof B === 'string') B = B.toLowerCase();
            if(A < B) return this.sort.dir==='asc' ? -1 : 1;
            if(A > B) return this.sort.dir==='asc' ? 1 : -1;
            return 0;
          });
        }

        return list;
      },
      lowStockCount(){
        return this.stok.filter(i => i.qty < i.safety || i.qty === 0).length;
      }
    },
    methods: {
      statusText(item){
        const st = this.computeStatus(item);
        if(st==='aman') return 'Aman';
        if(st==='menipis') return 'Menipis';
        if(st==='kosong') return 'Kosong';
        return '-';
      },
      statusClass(item){
        const st = this.computeStatus(item);
        if(st==='aman') return 'success';
        if(st==='menipis') return 'warning';
        if(st==='kosong') return 'danger';
        return '';
      },
      computeStatus(item){
        if(item.qty === 0) return 'kosong';
        if(item.qty < item.safety) return 'menipis';
        return 'aman';
      },
      resetFilters(){
        this.filter = { upbjj:'', kategori:'', status:'', showBelowSafety:false, showZero:false };
        this.sort = { by:'', dir:'asc' };
      },
      openEdit(idx){
        this.editIndex = idx;
        const it = JSON.parse(JSON.stringify(this.filteredAndSorted[idx]));
        // find original index in stok
        const originalIndex = this.stok.findIndex(s => s.kode === it.kode);
        if(originalIndex !== -1){
          this.editIndex = originalIndex;
          Object.assign(this.form, JSON.parse(JSON.stringify(this.stok[originalIndex])));
        } else {
          this.formErrors = 'Data tidak ditemukan.';
        }
      },
      addOrUpdate(){
        this.formErrors = '';
        // simple validation
        if(!this.form.kode || !this.form.judul){ this.formErrors = 'Kode dan Judul wajib.'; return; }
        if(this.form.qty<0 || this.form.safety<0 || this.form.harga<0){ this.formErrors = 'Nilai angka tidak boleh negatif.'; return; }

        if(this.editIndex===null){
          // check duplicate kode
          if(this.stok.some(s => s.kode === this.form.kode)){ this.formErrors = 'Kode sudah ada.'; return; }
          this.stok.push(JSON.parse(JSON.stringify(this.form)));
          this.clearForm();
        } else {
          Vue.set(this.stok, this.editIndex, JSON.parse(JSON.stringify(this.form)));
          this.editIndex = null;
          this.clearForm();
        }
      },
      clearForm(){
        this.form = { kode:'', judul:'', kategori: this.kategoriList[0]||'', upbjj: this.upbjjList[0]||'', lokasiRak:'', harga:0, qty:0, safety:0, catatanHTML:'' };
        this.editIndex = null;
        this.formErrors = '';
      },
      removeItem(idx){
        // idx is index in filteredAndSorted, so map to actual kode
        const kode = this.filteredAndSorted[idx] ? this.filteredAndSorted[idx].kode : null;
        if(!kode) return;
        const realIdx = this.stok.findIndex(s => s.kode === kode);
        if(realIdx!==-1){
          if(confirm('Hapus item '+kode+'?')) this.stok.splice(realIdx,1);
        }
      }
    },
    watch: {
      // watchers required by tugas: minimal 2 watchers
      'filter.upbjj'(newVal){
        // auto-reset kategori when upbjj changed
        if(!newVal) this.filter.kategori = '';
      },
      'form.qty'(nv, ov){
        if(nv < 0) this.form.qty = 0;
      }
    }
  });
})();