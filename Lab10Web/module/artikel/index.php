<?php defined('APP') or exit; ?>
<h2>Daftar Artikel</h2>
<p><a class="btn" href="<?= e(url('artikel/tambah')) ?>">Tambah Artikel</a></p>

<div class="list-controls">
    <div>
        <label for="keyword">Cari artikel</label>
        <input type="search" id="keyword" maxlength="100" placeholder="Ketik judul atau isi..." autocomplete="off">
    </div>
    <div>
        <label for="per-page">Data per halaman</label>
        <select id="per-page">
            <option value="5">5</option>
            <option value="10" selected>10</option>
            <option value="20">20</option>
        </select>
    </div>
    <div>
        <label for="sort">Urutan</label>
        <select id="sort">
            <option value="terbaru">Terbaru</option>
            <option value="terlama">Terlama</option>
        </select>
    </div>
</div>

<p id="status" aria-live="polite"></p>

<div id="article-list"
     data-endpoint="<?= e(url('api/artikel-list.php')) ?>"
     data-edit-url="<?= e(url('artikel/ubah')) ?>"
     data-delete-url="<?= e(url('artikel/hapus')) ?>"
     data-csrf="<?= e(csrf_token()) ?>"></div>

<nav id="pagination" class="pagination" aria-label="Navigasi halaman"></nav>
<noscript><p>Aktifkan JavaScript untuk melihat daftar artikel.</p></noscript>

<script src="<?= e(url('assets/js/artikel-list.js')) ?>" defer></script>
