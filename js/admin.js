const API_URL = 'admin.php';

async function apiRequest(action, method = 'GET', data = null) {
    const options = { method };

    if (data instanceof FormData) {
        options.body = data;
    } else if (data) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(data);
    }

    const res = await fetch(`${API_URL}?action=${action}`, options);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Ошибка запроса');
    return json;
}

function showAlert(message, type = 'success') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} position-fixed top-0 start-50 translate-middle-x mt-3 shadow`;
    alert.style.zIndex = 2000;
    alert.innerHTML = message;
    document.body.appendChild(alert);
    setTimeout(() => alert.remove(), 3000);
}

async function loadReviews() {
    try {
        const tableBody = document.getElementById('reviewsTableBody');
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center py-3">Загрузка отзывов...</td></tr>`;

        const data = await apiRequest('reviews_list');
        tableBody.innerHTML = '';

        if (!data.reviews || data.reviews.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-3">Отзывов пока нет</td></tr>`;
            return;
        }

        data.reviews.forEach(r => {
            const statusBadge =
                r.status === 'approved'
                    ? 'success'
                    : r.status === 'rejected'
                        ? 'danger'
                        : 'warning text-dark';

            const row = document.createElement('tr');
            row.dataset.id = r.id;
            row.innerHTML = `
                <td>${r.id}</td>
                <td>${r.full_name}</td>
                <td>${r.email}</td>
                <td>${(r.categories || '').split(', ').map(c => `<span class="badge bg-light text-dark">${c}</span>`).join(' ')}</td>
                <td>${r.text}</td>
                <td><span class="badge bg-${statusBadge}">${r.status}</span></td>
                <td class="text-center">
                    <button title="approved" class="btn btn-sm btn-success m-1" onclick="changeStatus(${r.id}, 'approved')">✓</button>
                    <button title="rejected" class="btn btn-sm btn-danger m-1" onclick="changeStatus(${r.id}, 'rejected')">✗</button>
                    <button class="btn btn-sm btn-outline-primary m-1" onclick="openEditModal(${r.id})">✎</button>
                    <button class="btn btn-sm btn-outline-danger m-1" onclick="deleteReview(${r.id})">🗑</button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    } catch (err) {
        showAlert('Ошибка при обновлении таблицы отзывов', 'danger');
    }
}

async function loadCategories() {
    try {
        const data = await apiRequest('categories_list');
        const list = document.getElementById('categoriesList');
        list.innerHTML = '';

        if (!data.categories || data.categories.length === 0) {
            const li = document.createElement('li');
            li.className = 'list-group-item text-center justify-content-between align-items-center text-muted py-3';
            li.innerHTML = `<span>Нет категорий</span>`;
            list.appendChild(li);
            return;
        }

        data.categories.forEach(cat => {
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center';
            li.dataset.id = cat.id;
            li.innerHTML = `
                <span>${cat.name}</span>
                <div>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editCategory(this)">✎</button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteCategory(this)">🗑</button>
                </div>
            `;
            list.appendChild(li);
        });

        const select = document.getElementById('editCategories');
        select.innerHTML = '';
        data.categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = cat.name;
            select.appendChild(opt);
        });
    } catch (err) {
        showAlert('Не удалось загрузить категории', 'danger');
    }
}

const catForm = document.getElementById('categoryForm');

catForm.addEventListener('submit', async e => {
    e.preventDefault();
    e.stopPropagation();

    if (!catForm.checkValidity()) {
        catForm.classList.add('was-validated');
        return;
    }

    const id = document.getElementById('categoryId').value;
    const name = document.getElementById('categoryName').value.trim();
    try {
        if (id) {
            await apiRequest('categories_update', 'PUT', { id, name });
            showAlert('Категория обновлена');
        } else {
            await apiRequest('categories_create', 'POST', { name });
            showAlert('Категория добавлена');
        }
        catForm.reset();
        document.getElementById('categoryId').value = '';
        await loadCategories();
    } catch (err) {
        showAlert(err.message, 'danger');
    }
});

function editCategory(btn) {
    const li = btn.closest('li');
    document.getElementById('categoryName').value = li.querySelector('span').textContent;
    document.getElementById('categoryId').value = li.dataset.id;
}

async function deleteCategory(btn) {
    const li = btn.closest('li');
    const id = li.dataset.id;
    if (confirm(`Удалить категорию "${li.querySelector('span').textContent}"?`)) {
        try {
            await apiRequest('categories_delete', 'DELETE', { id });
            li.remove();
            showAlert('Категория удалена');
        } catch (err) {
            showAlert('Ошибка удаления категории', 'danger');
        }
    }
}

async function deleteReview(id) {
    if (!confirm(`Удалить отзыв #${id}?`)) return;
    try {
        await apiRequest('reviews_delete', 'DELETE', { id });
        document.querySelector(`tr[data-id="${id}"]`)?.remove();
        showAlert('Отзыв удалён');
    } catch (err) {
        showAlert('Ошибка удаления отзыва', 'danger');
    }
}

async function changeStatus(id, status) {
    try {
        await apiRequest('reviews_status', 'PATCH', { id, status });
        await loadReviews();
        showAlert(`Статус отзыва #${id} изменён на "${status}"`);
    } catch (err) {
        showAlert('Ошибка изменения статуса', 'danger');
    }
}

const editModal = new bootstrap.Modal(document.getElementById('editReviewModal'));
const editForm = document.getElementById('editReviewForm');
const currentFilesContainer = document.getElementById('currentFilesContainer');

let currentFiles = [];

async function openEditModal(id) {
    try {
        const data = await apiRequest('reviews_list');
        const review = data.reviews.find(r => r.id == id);
        if (!review) throw new Error('Отзыв не найден');

        document.getElementById('editReviewId').value = review.id;
        document.getElementById('editFullName').value = review.full_name;
        document.getElementById('editEmail').value = review.email;
        document.getElementById('editText').value = review.text;
        document.getElementById('editStatus').value = review.status;

        const cats = (review.categories || '').split(', ').filter(Boolean);
        const select = document.getElementById('editCategories');
        [...select.options].forEach(opt => {
            opt.selected = cats.includes(opt.text);
        });

        currentFiles = review.files ? JSON.parse(review.files) : [];
        renderCurrentFiles();
        editModal.show();
    } catch (err) {
        showAlert('Ошибка загрузки отзыва', 'danger');
    }
}

function renderCurrentFiles() {

    if (currentFiles.length === 0) {
        currentFilesContainer.innerHTML = '<p class="text-muted">Нет прикрепленных файлов</p>';
        return;
    }

    currentFilesContainer.innerHTML = currentFiles.map(f =>
        `<div class="col-auto position-relative m-3">
            <img src="/${f}" class="img-thumbnail current-img" />
                <button type="button" class="btn btn-sm btn-danger position-absolute top-0 translate-middle badge rounded-pill del-img-btn">&times;</button>
        </div>`
    ).join('');

    initCurrentFilesHandlers();
}

function initCurrentFilesHandlers() {
    const container = document.getElementById('currentFilesContainer');
    if (!container) return;

    container.addEventListener('click', e => {
        const btn = e.target.closest('.del-img-btn');
        if (!btn) return;

        const wrapper = btn.closest('.position-relative');
        const img = wrapper?.querySelector('img');
        if (!img) return;

        const src = img.getAttribute('src');
        delCurrentIMG(src);

        wrapper.style.transition = 'opacity 0.3s';
        wrapper.style.opacity = '0';
        setTimeout(() => wrapper.remove(), 300);
    });
}

function delCurrentIMG(imgSrc) {
    if (!currentFiles || !Array.isArray(currentFiles)) {
        return;
    }

    const normalized = imgSrc.startsWith('/') ? imgSrc.slice(1) : imgSrc;

    const index = currentFiles.indexOf(normalized);
    if (index !== -1) {
        currentFiles.splice(index, 1);
    }
}

async function uploadFiles(files) {
    if (!files || files.length === 0) return [];
    const formData = new FormData();
    for (const file of files) formData.append('files[]', file);

    try {
        const data = await apiRequest('upload_file', 'POST', formData);

        if (data.files && data.files.length > 0) {
            return data.files;
        }
    } catch (err) {
        showAlert('Не удалось загрузить файлы', 'danger');
    }
}

async function reloadTable() {
    try {
        const tableBody = document.getElementById('reviewsTableBody');
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center py-3">Загрузка отзывов...</td></tr>`;

        const data = await apiRequest('reviews_list');
        tableBody.innerHTML = '';

        if (!data.reviews || data.reviews.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-3">Отзывов пока нет</td></tr>`;
            return;
        }

        data.reviews.forEach(r => {
            const statusBadge =
                r.status === 'approved'
                    ? 'success'
                    : r.status === 'rejected'
                        ? 'danger'
                        : 'warning text-dark';

            const row = document.createElement('tr');
            row.dataset.id = r.id;
            row.innerHTML = `
                <td>${r.id}</td>
                <td>${r.full_name}</td>
                <td>${r.email}</td>
                <td>${(r.categories || '').split(', ').map(c => `<span class="badge bg-light text-dark">${c}</span>`).join(' ')}</td>
                <td>${r.text}</td>
                <td><span class="badge bg-${statusBadge}">${r.status}</span></td>
                <td class="text-center">
                    <button class="btn btn-sm btn-success me-1" onclick="changeStatus(${r.id}, 'approved')">✓</button>
                    <button class="btn btn-sm btn-danger me-1" onclick="changeStatus(${r.id}, 'rejected')">✗</button>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditModal(${r.id})">✎</button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteReview(${r.id})">🗑</button>
                </td>
            `;
            tableBody.appendChild(row);
        });

        showAlert('Список отзывов обновлён', 'info');
    } catch (err) {
        showAlert('Ошибка при обновлении таблицы отзывов', 'danger');
    }
}

editForm.addEventListener('submit', async e => {
    e.preventDefault();
    e.stopPropagation();

    if (!editForm.checkValidity()) {
        editForm.classList.add('was-validated');
        return;
    }

    const id = document.getElementById('editReviewId').value;
    const full_name = document.getElementById('editFullName').value.trim();
    const email = document.getElementById('editEmail').value.trim();
    const text = document.getElementById('editText').value.trim();
    const status = document.getElementById('editStatus').value;
    const categories = [...document.getElementById('editCategories').selectedOptions].map(o => o.value);
    const newFilesInput = document.getElementById('editFiles').files;

    const submitButton = editForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Сохранение...`;

    try {
        let newFiles = [];
        if (newFilesInput.length > 0) {
            newFiles = await uploadFiles(newFilesInput);
        }

        const filesToSave = [...currentFiles, ...newFiles];

        await apiRequest('reviews_update', 'PUT', {
            id, full_name, email, text, status, categories, files: filesToSave
        });

        submitButton.innerHTML = `Сохранить`;
        editModal.hide();

        editForm.reset();
        editForm.classList.remove('was-validated');

        await loadReviews();
        showAlert('Отзыв обновлён');
    } catch (err) {
        showAlert('Ошибка сохранения', 'danger');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const reloadBtn = document.getElementById('reloadButton');
    if (reloadBtn) {
        reloadBtn.addEventListener('click', async () => {
            reloadBtn.disabled = true;
            reloadBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Обновление...`;

            try {
                await reloadTable();
            } finally {
                reloadBtn.disabled = false;
                reloadBtn.innerHTML = `🔄 Обновить`;
            }
        });
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([loadReviews(), loadCategories()]);
    showAlert('Данные загружены', 'info');
});
