// My render script
const API_URL = '/api/products';
const limit = 6;
let currentPage = 1;
let totalPages = 1;

const productContainer = document.querySelector('#products');
const statusElement = document.querySelector('#status');
const prevButton = document.querySelector('#pagination button:first-child');
const nextButton = document.querySelector('#pagination button:last-child');
const pageInfo = document.querySelector('.page-info');

// Single product html from assignment1
function createProductHTML(p) {
    const price = p.sale_price
        ? `<span class="sale">$${p.sale_price}</span>
       <span class="old-price">$${p.price}</span>`
        : `$${p.price}`;

    let stockClass = 'in-stock';
    let stockText = `In stock · ${p.stock_quantity} pcs`;
    if (p.stock_quantity === 0) {
        stockClass = 'out';
        stockText = 'Out of stock';
    } else if (p.stock_quantity <= p.min_stock_level) {
        stockClass = 'low';
        stockText = `Low stock · ${p.stock_quantity} pcs`;
    }

    return `
    <div class="product-thumb"><img src="https://picsum.photos/seed/${p.sku}/300/300" alt="${p.name}" style="width:100%;height:100%;object-fit:cover"></div>
    <div class="product-info">
      <div class="product-top">
        <h2 class="product-title">${p.name}</h2>
        ${p.is_featured ? '<span class="label label-featured">Featured</span>' : ''}
      </div>
      <p class="product-desc">${p.description ?? ''}</p>
      <dl class="product-specs">
        <div><dt>SKU</dt><dd>${p.sku}</dd></div>
        <div><dt>Rating</dt><dd>${p.rating_average} / 5 (${p.rating_count})</dd></div>
        <div><dt>Weight</dt><dd>${p.weight ?? '—'} kg</dd></div>
      </dl>
    </div>
    <div class="product-side">
      <p class="price">${price}</p>
      <p class="stock ${stockClass}">${stockText}</p>
      <button type="button" class="btn btn-primary">Add to wishlist</button>
    </div>
  `;
}

// Render products from assignment1
async function renderProducts(page) {
    try {
        const res = await fetch(`${API_URL}?page=${page}&limit=${limit}`, {
            headers: { Authorization: `Caller ${localStorage.getItem(TOKEN_KEY)}` },
        });
        if (res.status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            return updateView();
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const { data, pagination } = await res.json();
        currentPage = pagination.page;
        totalPages = pagination.totalPages;

        productContainer.innerHTML = '';
        data.forEach(p => {
            const li = document.createElement('li');
            li.className = 'product' + (p.is_featured ? ' featured' : '');
            li.innerHTML = createProductHTML(p);
            productContainer.appendChild(li);
        });

        statusElement.textContent = `Showing ${data.length} of ${pagination.total} products`;
        pageInfo.textContent = `${currentPage} / ${totalPages}`;
        prevButton.disabled = !pagination.hasPrev;
        nextButton.disabled = !pagination.hasNext;
    } catch (err) {
        statusElement.textContent = 'Failed to load products';
        console.error(err);
    }
}

// Change pages on click forward, previous
prevButton.addEventListener('click', () => {
    if (currentPage > 1) renderProducts(currentPage - 1);
});

nextButton.addEventListener('click', () => {
    if (currentPage < totalPages) renderProducts(currentPage + 1);
});

const TOKEN_KEY = 'token';
const $ = (id) => document.getElementById(id);

// create token, payload for user header we construct later
function getUser() {
    try {
        const token = localStorage.getItem(TOKEN_KEY);
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return payload.exp > Date.now() / 1000 ? payload.login : null;
    } catch {
        return null;
    }
}

// Show different pages: log in or catalog screen depending on whether we have token or not
function updateView() {
    const user = getUser();
    $('login-view').hidden = !!user;
    $('app').hidden = !user;
    if (user) {
        $('user-name').textContent = user;
        renderProducts(1);
    }
}

$('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const myResp = await fetch('/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: $('login').value, password: $('password').value }),
    });
    if (!myResp.ok) {
        $('login-error').textContent = 'Wrong login or password';
        return;
    }
    localStorage.setItem(TOKEN_KEY, (await myResp.json()).token);
    $('login-error').textContent = '';
    e.target.reset();
    updateView();
});

$('logout-btn').addEventListener('click', () => {
    localStorage.removeItem(TOKEN_KEY);
    updateView();
});

updateView();