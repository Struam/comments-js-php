const API_URL = 'reviews.php';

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

function escapeHtml(str = '') {
    return String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

async function loadReviews() {
    try {
        const container = document.getElementById('reviewsList');
        container.innerHTML = `<p class="text-center py-3">Загрузка отзывов...</p>`;
        const data = await apiRequest('reviews_list');
        container.innerHTML = '';

        if (!data.reviews || data.reviews.length === 0) {
            container.innerHTML = `<p class="text-center text-muted py-3">Отзывов пока нет</p>`;
            return;
        }

        data.reviews.forEach(r => {
            const statusBadge =
                r.status === 'approved'
                    ? 'success'
                    : r.status === 'rejected'
                        ? 'danger'
                        : 'warning text-dark';

            const catsHtml = (r.categories || '').split(', ').map(c => `<span class="badge bg-light text-dark">${escapeHtml(c)}</span>`).join(' ');

            const files = r.files ? JSON.parse(r.files) : [];
            const filesHtml = files.map(f =>
                `<img src="/${escapeHtml(f)}"
                     data-full="/${escapeHtml(f)}"
                     class="img-thumbnail m-2 review-img">`
            ).join('');

            const div = document.createElement('div');
            div.className = 'card review-card';
            div.innerHTML = `
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h3 class="h6 mb-1">${escapeHtml(r.full_name)}</h3>
                        <div class="text-muted small">${escapeHtml(r.email)} · <time dateTime="${r.created_at}">${r.created_at}</time></div>
                    </div>
                    <div class="text-end">
                        <span class="small text-muted">Статус:</span> <span class="badge bg-${statusBadge}">${escapeHtml(r.status)}</span>
                    </div>
                </div>
                <p class="mt-3 mb-1">${escapeHtml(r.text)}</p>
                <div class="small text-muted">Категории:
                    ${catsHtml}
                </div>
                ${filesHtml ? `<div class="file-list mt-2">${filesHtml}</div>` : ''}
            </div>
            `;

            container.appendChild(div);
        });

        initImgShow();
    } catch (err) {
        showAlert('Не удалось загрузить отзывы', 'danger');
    }
}

function initImgShow() {
    document.getElementById('reviewsList').addEventListener('click', e => {
        const img = e.target.closest('.review-img');
        if (!img) return;
        modalImage.src = img.getAttribute('data-full');
        imageModal.show();
    });
}

async function loadCategories() {
    try {
        const data = await apiRequest('categories_list');
        const select = document.getElementById('categories');
        select.innerHTML = '';

        if (!data.categories || data.categories.length === 0) {
            const opt = document.createElement('option');
            opt.value = '0';
            opt.innerHTML = `Нет категорий`;
            select.appendChild(opt);
            return;
        }

        data.categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.innerHTML = cat.name;
            select.appendChild(option);
        });
    } catch (err) {
        showAlert('Не удалось загрузить категории', 'danger');
    }
}

const reviewForm = document.getElementById('reviewForm');

reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!reviewForm.checkValidity()) {
        reviewForm.classList.add('was-validated');
        return;
    }

    const formData = new FormData(reviewForm);
    const files = formData.getAll('files[]');

    for (const file of files) {
        if (!file || file.size === 0) continue;
        if (!file.type.startsWith('image/')) {
            showAlert(`Файл ${file.name} должен быть изображением`, 'danger');
            return;
        }
    }

    const submitButton = reviewForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Отправка...`;

    try {
        await apiRequest('reviews_create', 'POST', formData);
        showAlert('Отзыв успешно добавлен', 'success');
        reviewForm.reset();
        reviewForm.classList.remove('was-validated');
        await loadReviews();
    } catch (err) {
        showAlert(err.message || 'Ошибка при отправке отзыва', 'danger');
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Отправить отзыв';
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([loadReviews(), loadCategories()]);

    const imageModalEl = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    const imageModal = bootstrap.Modal.getOrCreateInstance(imageModalEl);

    window.imageModal = imageModal;
    window.modalImage = modalImage;
});
