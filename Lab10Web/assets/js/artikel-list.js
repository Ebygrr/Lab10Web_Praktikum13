(() => {
    'use strict';

    const list = document.getElementById('article-list');
    if (!list) return;

    const keywordInput = document.getElementById('keyword');
    const perPageSelect = document.getElementById('per-page');
    const sortSelect = document.getElementById('sort');
    const status = document.getElementById('status');
    const pagination = document.getElementById('pagination');
    const { endpoint, editUrl, deleteUrl, csrf } = list.dataset;

    let debounceTimer = null;
    let controller = null;

    // Semua teks dari server dimasukkan lewat textContent, bukan innerHTML.
    function el(tag, text, props = {}) {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        Object.assign(node, props);
        return node;
    }

    async function loadArticles(page = 1) {
        // Batalkan request lama agar respons yang terlambat tidak menimpa hasil baru.
        if (controller) controller.abort();
        controller = new AbortController();

        const params = new URLSearchParams({
            q: keywordInput.value.trim(),
            page: String(page),
            per_page: perPageSelect.value,
            sort: sortSelect.value
        });

        status.textContent = 'Memuat data...';
        list.setAttribute('aria-busy', 'true');

        try {
            const response = await fetch(`${endpoint}?${params}`, {
                credentials: 'same-origin',
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
            if (response.status === 401) throw new Error('Sesi berakhir. Silakan login kembali.');
            if (!response.ok) throw new Error(`Gagal memuat data (HTTP ${response.status}).`);

            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Permintaan gagal.');

            renderTable(result.data, result.pagination);
            renderPagination(result.pagination);
            status.textContent = `${result.pagination.total} data ditemukan.`;
            list.setAttribute('aria-busy', 'false');
        } catch (error) {
            if (error.name === 'AbortError') return;
            list.textContent = 'Data gagal dimuat.';
            pagination.replaceChildren();
            // Error jaringan atau JSON rusak tidak ditampilkan mentah ke pengguna.
            status.textContent = ['TypeError', 'SyntaxError'].includes(error.name)
                ? 'Terjadi kesalahan saat mengambil data.'
                : error.message;
            list.setAttribute('aria-busy', 'false');
            console.error(error);
        }
    }

    function renderTable(items, info) {
        list.replaceChildren();
        if (items.length === 0) {
            list.textContent = 'Data tidak ditemukan.';
            return;
        }

        const table = el('table', null, { className: 'data-table' });
        const head = table.insertRow();
        ['No', 'Judul', 'Kategori', 'Status', 'Tag', 'Dibuat', 'Aksi']
            .forEach((name) => head.append(el('th', name)));

        const start = (info.current_page - 1) * info.per_page;
        items.forEach((item, index) => {
            const row = table.insertRow();
            row.insertCell().textContent = start + index + 1;

            const titleCell = row.insertCell();
            titleCell.append(el('strong', item.judul), el('small', item.isi, { className: 'excerpt' }));

            row.insertCell().textContent = item.kategori ?? '-';
            row.insertCell().append(el('span', item.status, { className: `badge ${item.status}` }));
            row.insertCell().textContent = item.tag;
            row.insertCell().textContent = item.created_at;
            row.insertCell().append(
                el('a', 'Ubah', { className: 'btn', href: `${editUrl}?id=${encodeURIComponent(item.id)}` }),
                ' ',
                deleteForm(item)
            );
        });
        list.append(table);
    }

    function deleteForm(item) {
        const form = el('form', null, { className: 'inline-form', method: 'post', action: deleteUrl });
        form.append(
            el('input', null, { type: 'hidden', name: 'id', value: item.id }),
            el('input', null, { type: 'hidden', name: 'csrf', value: csrf }),
            el('button', 'Hapus', { type: 'submit', className: 'danger' })
        );
        form.addEventListener('submit', (event) => {
            if (!window.confirm(`Hapus artikel "${item.judul}"?`)) event.preventDefault();
        });
        return form;
    }

    function renderPagination(info) {
        pagination.replaceChildren();
        const { current_page: current, total_pages: last } = info;
        if (last <= 1) return;

        function button(label, page, disabled = false) {
            const node = el('button', label, { type: 'button', disabled });
            node.addEventListener('click', () => loadArticles(page));
            pagination.append(node);
            return node;
        }

        button('Sebelumnya', current - 1, current <= 1);

        // Tampilkan halaman pertama, terakhir, dan sekitar halaman aktif.
        let previous = 0;
        for (let page = 1; page <= last; page++) {
            if (page !== 1 && page !== last && Math.abs(page - current) > 2) continue;
            if (page - previous > 1) pagination.append(el('span', '…'));
            const node = button(String(page), page);
            if (page === current) {
                node.className = 'active';
                node.setAttribute('aria-current', 'page');
            }
            previous = page;
        }

        button('Berikutnya', current + 1, current >= last);
        pagination.append(el('span', `Halaman ${current} dari ${last}`));
    }

    keywordInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => loadArticles(1), 350);
    });
    perPageSelect.addEventListener('change', () => loadArticles(1));
    sortSelect.addEventListener('change', () => loadArticles(1));

    loadArticles(1);
})();
