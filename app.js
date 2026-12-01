const main = document.querySelector('main');
const loading = document.querySelector('#loading');
const loadMoreBtn = document.getElementById('loadMore');

async function getProducts(limit = 10, skip = 0) {
    const response = await fetch(`https://dummyjson.com/products?limit=${limit}&skip=${skip}`);
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    return data; 
}

async function getCategory() {
    const response = await fetch('https://dummyjson.com/products/category-list');
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    return data;
}

function createCard (product){
    const card = document.createElement('div');
    card.classList.add('card');
    card.dataset.id = product.id;
    const cardImg = document.createElement('img');
    cardImg.classList.add('cardImg');
    cardImg.src = product.thumbnail;
    cardImg.alt = product.title;
    const cardInfo = document.createElement('div');
    cardInfo.classList.add('cardInfo');
    const cardTitle = document.createElement('h3');
    cardTitle.classList.add('cardTitle');
    cardTitle.textContent = product.title
    const cardCategory = document.createElement('p');
    cardCategory.classList.add('cardCategory');
    cardCategory.textContent = `Категория: ${product.category}`;
    const cardPrice = document.createElement('p');
    cardPrice.classList.add('cardPrice');
    cardPrice.textContent = `Цена: ${product.price} $`;
    const cardRating = document.createElement('p');
    cardRating.classList.add('cardRating');
    cardRating.textContent = `Рейтинг: ${product.rating}`;
    const cardBtn = document.createElement('button');
    cardBtn.classList.add('cardBtn');
    cardBtn.textContent = 'В избранное';
    

    card.append(cardImg);
    card.append(cardInfo);
    card.append(cardBtn);
    cardInfo.append(cardTitle);
    cardInfo.append(cardCategory);
    cardInfo.append(cardPrice);
    cardInfo.append(cardRating);

    return card;
}

async function render(products) {
    const fragment = document.createDocumentFragment();
    main.querySelectorAll('.card').forEach(card => card.remove());
    for (const p of products) {
        fragment.appendChild(createCard(p));
    }
    main.appendChild(fragment);
}

let currentProducts = []; 
let skip = 0;
let total = 0;

async function start() {
    loading.textContent = 'Загрузка...';
    try {
        const data = await getProducts(10, 0);
        currentProducts = data.products;
        skip = data.products.length;
        total = data.total;
        render(currentProducts);
        loading.textContent = '';
        loadMoreBtn.style.display = 'inline-block';
    } catch (error) {
        loading.textContent = error.message;
    }
}

async function loadMore() {
    loading.textContent = 'Загрузка...';
    try {
        const data = await getProducts(10, skip);
        currentProducts = currentProducts.concat(data.products);
        skip += data.products.length;
        render(currentProducts);
        loading.textContent = '';

        if (currentProducts.length >= total) {
            loadMoreBtn.style.display = 'none';
        }
    } catch (error) {
        loading.textContent = error.message;
    }
}

loadMoreBtn.addEventListener('click', loadMore);

const categorySelect = document.getElementById('category-select');

async function loadCategories() {
    try {
        const categories = await getCategory();
        for (const c of categories) {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            categorySelect.appendChild(opt);
        }
    } catch (error) {
        loading.textContent = error.message;
    }
}

categorySelect.addEventListener('change', async () => {
    const category = categorySelect.value;
    if (!category) {
        loadMoreBtn.style.display = 'inline-block';
        await start();
        return;
    }
    loading.textContent = 'Загрузка...';
    try {
        const response = await fetch(`https://dummyjson.com/products/category/${category}`);
        if (!response.ok) throw new Error(response.status);
        const data = await response.json();
        currentProducts = data.products;
        render(currentProducts);
        loading.textContent = '';
        loadMoreBtn.style.display = 'none'; 
    } catch (error) {
        loading.textContent = error.message;
    }
});

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');

searchForm.addEventListener('submit', async (element) => {
    element.preventDefault();
    const q = searchInput.value.trim();
    categorySelect.value = ''; 

    if (!q) { await start(); return; }

    loading.textContent = 'Загрузка...';
    try {
        const response = await fetch(`https://dummyjson.com/products/search?q=${q}`);
        if (!response.ok) throw new Error(response.status);
        const data = await response.json();
        currentProducts = data.products;
        render(currentProducts);
        loading.textContent = data.products.length ? '' : 'Ничего не найдено';
        loadMoreBtn.style.display = 'none';
    } catch (error) {
        loading.textContent = error.message;
    }
});

const sortSelect = document.getElementById('sort-select');

sortSelect.addEventListener('change', () => {
    const mode = sortSelect.value;
    if (!mode) { render(currentProducts); return; }

    const sorted = currentProducts.slice(); 

    if (mode === 'price-asc')  sorted.sort((a, b) => a.price - b.price);
    if (mode === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (mode === 'rating-asc')  sorted.sort((a, b) => (a.rating ?? 0) - (b.rating ?? 0));
    if (mode === 'rating-desc') sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

    render(sorted);
});

document.getElementById('reset-btn').addEventListener('click', () => {
    searchInput.value = '';
    categorySelect.value = '';
    sortSelect.value = '';
    loadMoreBtn.style.display = 'inline-block';
    start();
});

const FAV_KEY = 'catalog_favs';

function getFavs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; }
    catch { return []; }
}
function saveFavs(arr) { localStorage.setItem(FAV_KEY, JSON.stringify(arr)); }

function isFav(product) {
    return getFavs().some(p => String(p.id) === String(product.id));
}

function toggleFav(product) {
    const favs = getFavs();
    const exists = favs.some(p => String(p.id) === String(product.id));
    if (exists) {
        saveFavs(favs.filter(p => String(p.id) !== String(product.id)));
    } else {
        favs.push(product);
        saveFavs(favs);
    }
}

const modal = document.getElementById('modal');
const modalContent = document.getElementById('modal-content');

function openModal() { modal.style.display = 'flex'; }
function closeModal() {
    modal.style.display = 'none';
    modalContent.innerHTML = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);

// клик по тёмному фону
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

// Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display !== 'none') closeModal();
});

// ОДИН обработчик на весь <main>
main.addEventListener('click', async (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const id = card.dataset.id;
    if (e.target.dataset.action === 'fav') {
        if (e.target.textContent === 'В избранное') {
            e.target.textContent = 'В избранном';
        } else {
            e.target.textContent = 'В избранное';
        }
        return;
    }
    modalContent.textContent = 'Загрузка...';
    openModal();
    try {
        const res = await fetch(`https://dummyjson.com/products/${id}`);
        if (!res.ok) throw new Error(res.status);
        const p = await res.json();
        modalContent.innerHTML = '';
        const h = document.createElement('h3');
        h.textContent = p.title;
        modalContent.appendChild(h);
        const desc = document.createElement('p');
        desc.textContent = p.description;
        modalContent.appendChild(desc);
        const info = document.createElement('p');
        info.textContent =
            'Бренд: ' + (p.brand || '—') +
            ' | Остаток: ' + p.stock +
            ' | Цена: ' + p.price + ' $' +
            ' | Рейтинг: ' + (p.rating ?? '—');
        modalContent.appendChild(info);
    } catch (error) {
        modalContent.textContent = error.message;
    }
});

loadCategories();

start();