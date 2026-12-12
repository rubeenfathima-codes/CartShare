/* =================================
   CARTSHARE - COMPLETE ROOM & CART
================================= */

const STORAGE_KEY = "cartshareRooms";
const SESSION_KEY = "cartshareCurrentRoom";
const USER_KEY = "cartshareCurrentUser";

// STORAGE FUNCTIONS

function getRooms() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
}

function saveRooms(rooms) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
}

function safeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function currentRoom() {
    return sessionStorage.getItem(SESSION_KEY);
}

// ROOM OPTIONS

function showRoomOptions() {
    document.getElementById("roomModal")?.remove();

    const modal = document.createElement("div");
    modal.id = "roomModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <div class="modal-box">
            <button class="close-modal"
                onclick="closeRoomOptions()">×</button>

            <span class="tag">WELCOME TO CARTSHARE</span>
            <h2>Let's shop together.</h2>
            <p>Create a new shopping room or join your group's room.</p>

            <div class="modal-actions">
                <button class="primary-btn" onclick="createRoom()">
                    + Create a Room
                </button>

                <button class="secondary-room-btn" onclick="joinRoom()">
                    Join a Room
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

function closeRoomOptions() {
    document.getElementById("roomModal")?.remove();
}

// ROOM CREATION

function generateRoomCode() {
    const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";

    for (let i = 0; i < 6; i++) {
        code += characters[
            Math.floor(Math.random() * characters.length)
        ];
    }

    return code;
}

function createRoom() {
    const name = prompt("Enter your name:");

    if (!name || !name.trim()) return;

    const user = name.trim();
    const rooms = getRooms();

    let code;

    do {
        code = generateRoomCode();
    } while (rooms[code]);

    rooms[code] = {
        code,
        creator: user,
        participants: [user],
        items: [],
        activity: [{
            message: user + " created this room",
            time: new Date().toLocaleString()
        }]
    };

    saveRooms(rooms);

    sessionStorage.setItem(SESSION_KEY, code);
    sessionStorage.setItem(USER_KEY, user);

    closeRoomOptions();
    openRoom(code);
}

// JOIN ROOM

function joinRoom() {
    const name = prompt("Enter your name:");

    if (!name || !name.trim()) return;

    const user = name.trim();
    const code = prompt("Enter the six-character room code:");

    if (!code || !code.trim()) return;

    const roomCode = code.trim().toUpperCase();
    const rooms = getRooms();

    if (!rooms[roomCode]) {
        alert("Room not found. Check the code.");
        return;
    }

    const room = rooms[roomCode];

    if (!room.participants.includes(user)) {
        room.participants.push(user);
    }

    room.activity.push({
        message: user + " joined the room",
        time: new Date().toLocaleString()
    });

    saveRooms(rooms);

    sessionStorage.setItem(SESSION_KEY, roomCode);
    sessionStorage.setItem(USER_KEY, user);

    closeRoomOptions();
    openRoom(roomCode);
}

// OPEN ROOM DASHBOARD

function openRoom(code) {
    const room = getRooms()[code];

    if (!room) {
        alert("Room unavailable.");
        return;
    }

    const user = sessionStorage.getItem(USER_KEY);

    if (!user) {
        alert("Please join the room again.");
        location.reload();
        return;
    }

    document.body.innerHTML = `
        <header class="room-navbar">
            <a class="logo" href="#" onclick="location.reload()">
                cart<span>share.</span>
            </a>

            <div class="room-code">
                ROOM CODE:
                <strong>${safeText(code)}</strong>
            </div>

            <button class="leave-btn" onclick="leaveRoom()">
                Leave Room
            </button>
        </header>

        <main class="room-dashboard">

            <div class="room-heading">
                <span class="tag">YOUR SHARED SHOPPING SPACE</span>
                <h1>Let's get shopping.</h1>
                <p>Welcome, ${safeText(user)}!</p>
            </div>

            <div class="room-layout">

                <section class="room-main-card">

                    <div class="room-section-title">
                        <div>
                            <h2>Shared Cart</h2>
                            <p>Everything your group needs.</p>
                        </div>

                        <span class="cart-count" id="cartCount">
                            0 ITEMS
                        </span>
                    </div>

                    <form id="productForm" class="product-form">
                        <input
                            type="text"
                            id="productName"
                            placeholder="Enter product name"
                            maxlength="80"
                            required
                        >

                        <input
                            type="number"
                            id="productPrice"
                            placeholder="Price (₹)"
                            min="0.01"
                            max="10000000"
                            step="0.01"
                            required
                        >

                        <button type="submit" class="primary-btn">
                            + Add Product
                        </button>
                    </form>

                    <div id="cartItems" class="cart-items"></div>

                    <div class="room-total">
                        <span>Total Amount</span>
                        <strong id="cartTotal">₹0.00</strong>
                    </div>
                    <button type="button" class="receipt-btn" onclick="generateReceipt()">
                        🧾 Generate Group Receipt
                    </button>

                </section>

                <aside class="room-sidebar">

                    <div class="side-card">
                        <h3>Room Members</h3>
                        <div id="roomMembers"></div>
                    </div>

                    <div class="side-card">
                        <h3>Room Activity</h3>
                        <div id="roomActivity"></div>
                    </div>

                </aside>

            </div>

            <button class="back-home" onclick="location.reload()">
                ← Back to Homepage
            </button>

        </main>
    `;

    document.getElementById("productForm")
        .addEventListener("submit", addProduct);

    renderRoom(code);
}

// ADD PRODUCT

function addProduct(event) {
    event.preventDefault();

    const nameInput = document.getElementById("productName");
    const priceInput = document.getElementById("productPrice");

    const name = nameInput.value.trim();
    const price = Number(priceInput.value);

    if (!name || name.length > 80) {
        alert("Enter a valid product name.");
        return;
    }

    if (!Number.isFinite(price) || price <= 0 || price > 10000000) {
        alert("Enter a valid product price.");
        return;
    }

    const code = currentRoom();
    const rooms = getRooms();
    const room = rooms[code];

    if (!room) {
        alert("Room not found.");
        return;
    }

    const user = sessionStorage.getItem(USER_KEY);

    room.items.push({
        id: Date.now().toString() +
            Math.random().toString(36).slice(2, 7),
        name,
        price,
        addedBy: user
    });

    room.activity.push({
        message: user + " added " + name,
        time: new Date().toLocaleString()
    });

    saveRooms(rooms);

    nameInput.value = "";
    priceInput.value = "";

    renderRoom(code);
}

// REMOVE PRODUCT

function removeProduct(id) {
    const code = currentRoom();
    const rooms = getRooms();
    const room = rooms[code];

    if (!room) return;

    const item = room.items.find(product => product.id === id);

    if (!item) return;

    const user = sessionStorage.getItem(USER_KEY);

    room.items = room.items.filter(
        product => product.id !== id
    );

    room.activity.push({
        message: user + " removed " + item.name,
        time: new Date().toLocaleString()
    });

    saveRooms(rooms);
    renderRoom(code);
}

// RENDER CART, MEMBERS AND ACTIVITY

function renderRoom(code) {
    const room = getRooms()[code];

    if (!room) return;

    const cart = document.getElementById("cartItems");

    if (cart) {
        if (room.items.length === 0) {
            cart.innerHTML = `
                <div class="empty-cart">
                    <div class="empty-icon">🛍️</div>
                    <h3>Your cart is waiting</h3>
                    <p>Start adding products to your shared cart.</p>
                </div>
            `;
        } else {
            cart.innerHTML = room.items.map(item => `
                <div class="cart-product">
                    <div class="cart-product-info">
                        <strong>${safeText(item.name)}</strong>
                        <small>Added by ${safeText(item.addedBy)}</small>
                    </div>

                    <strong class="cart-price">
                        ₹${item.price.toFixed(2)}
                    </strong>

                    <button
                        class="remove-product"
                        onclick="removeProduct('${safeText(item.id)}')"
                        aria-label="Remove ${safeText(item.name)}"
                    >
                        ×
                    </button>
                </div>
            `).join("");
        }
    }

    const count = document.getElementById("cartCount");

    if (count) {
        count.textContent =
            room.items.length + " ITEMS";
    }

    const total = room.items.reduce(
        (sum, item) => sum + item.price, 0
    );

    const totalElement = document.getElementById("cartTotal");

    if (totalElement) {
        totalElement.textContent =
            "₹" + total.toFixed(2);
    }

    const members = document.getElementById("roomMembers");

    if (members) {
        members.innerHTML = room.participants.map(name => `
            <div class="member-row">
                <span class="member-avatar">
                    ${safeText(name.charAt(0).toUpperCase())}
                </span>
                <span>${safeText(name)}</span>
            </div>
        `).join("");
    }

    const activity = document.getElementById("roomActivity");

    if (activity) {
        activity.innerHTML = room.activity
            .slice(-8)
            .reverse()
            .map(entry => `
                <div class="activity-entry">
                    <p>${safeText(entry.message)}</p>
                    <small>${safeText(entry.time)}</small>
                </div>
            `).join("");
    }
}

// SYNCHRONIZE BROWSER TABS

window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY) {
        const code = currentRoom();

        if (code && document.getElementById("productForm")) {
            renderRoom(code);
        }
    }
});

// LEAVE ROOM

function leaveRoom() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(USER_KEY);
    location.reload();
}
function generateReceipt() {
    const roomCode = currentRoom();
    const rooms = getRooms();
    const room = rooms[roomCode];

    if (!room) {
        alert("Room not found. Please open a room first.");
        return;
    }

    if (!room.items || room.items.length === 0) {
        alert("Your cart is empty.");
        return;
    }

    const total = room.items.reduce(
        (sum, item) => sum + Number(item.price),
        0
    );

    const receiptWindow = window.open("", "_blank");

    if (!receiptWindow) {
        alert("Please allow pop-ups to print your receipt.");
        return;
    }

    const itemsHTML = room.items.map(item => `
        <tr>
            <td>${safeText(item.name)}</td>
            <td class="price">₹${Number(item.price).toFixed(2)}</td>
        </tr>
    `).join("");

    receiptWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>CartShare Group Receipt</title>
            <style>
                :root {
                    color-scheme: light;
                    --burgundy: #511b32;
                    --wine: #853d58;
                    --blush: #e9c5ce;
                    --light-blush: #f8e8eb;
                    --cream: #fff5f3;
                    --dark: #321725;
                    --muted: #806c73;
                    --border: #f0dfe3;
                }
                * {
                    box-sizing: border-box;
                }
                body {
                    margin: 0;
                    padding: 36px 18px;
                    background: var(--cream);
                    color: var(--dark);
                    font-family: Arial, sans-serif;
                }
                .receipt {
                    max-width: 680px;
                    margin: 0 auto;
                    padding: 42px;
                    background: #fff;
                    border: 1px solid var(--border);
                    border-top: 6px solid var(--burgundy);
                    border-radius: 12px;
                    box-shadow: 0 12px 40px rgba(81, 27, 50, 0.1);
                }
                h1 {
                    margin: 0;
                    color: var(--burgundy);
                    font-family: Georgia, serif;
                    font-size: 34px;
                    text-align: center;
                    letter-spacing: -1px;
                }
                .subtitle {
                    margin: 8px 0 28px;
                    color: var(--muted);
                    font-size: 13px;
                    text-align: center;
                }
                .metadata {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 12px;
                    margin-bottom: 28px;
                }
                .metadata p {
                    margin: 0;
                    padding: 12px;
                    background: var(--light-blush);
                    border-radius: 7px;
                    font-size: 12px;
                }
                .metadata strong {
                    display: block;
                    margin-bottom: 5px;
                    color: var(--wine);
                    font-size: 10px;
                    text-transform: uppercase;
                    letter-spacing: 0.7px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                }
                th, td {
                    padding: 14px 10px;
                    border-bottom: 1px solid var(--border);
                    text-align: left;
                    font-size: 13px;
                }
                th {
                    color: var(--wine);
                    font-size: 10px;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }
                .price {
                    color: var(--burgundy);
                    font-weight: 700;
                    text-align: right;
                    white-space: nowrap;
                }
                th:last-child {
                    text-align: right;
                }
                .total {
                    text-align: right;
                    margin-top: 22px;
                    color: var(--burgundy);
                    font-size: 21px;
                    font-weight: 700;
                }
                .footer {
                    padding-top: 22px;
                    margin-top: 28px;
                    border-top: 1px solid var(--border);
                    color: var(--muted);
                    font-size: 12px;
                    text-align: center;
                }
                .print-button {
                    display: block;
                    margin: 24px auto 0;
                    padding: 12px 20px;
                    border: 0;
                    border-radius: 6px;
                    background: var(--burgundy);
                    color: #fff;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }
                .print-button:hover {
                    background: var(--wine);
                }
                @media (max-width: 520px) {
                    body {
                        padding: 18px 10px;
                    }
                    .receipt {
                        padding: 26px 20px;
                    }
                    .metadata {
                        grid-template-columns: 1fr;
                    }
                }
                @media print {
                    @page {
                        margin: 16mm;
                    }
                    body {
                        padding: 0;
                        background: #fff;
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                    .receipt {
                        max-width: none;
                        padding: 24px;
                        border: 1px solid var(--border);
                        border-top: 5px solid var(--burgundy);
                        border-radius: 0;
                        box-shadow: none;
                    }
                    .print-button {
                        display: none;
                    }
                }
            </style>
        </head>
        <body>
            <div class="receipt">
                <h1>CartShare</h1>
                <p class="subtitle">Group Shopping Receipt</p>

                <div class="metadata">
                    <p><strong>Room code</strong>${safeText(roomCode)}</p>
                    <p><strong>Members</strong>${room.participants.length}</p>
                    <p><strong>Date</strong>${new Date().toLocaleDateString("en-IN")}</p>
                </div>

                <table>
                    <thead>
                        <tr><th>Product</th><th>Price</th></tr>
                    </thead>
                    <tbody>${itemsHTML}</tbody>
                </table>

                <div class="total">Total: ₹${total.toFixed(2)}</div>

                <div class="footer">
                    Thank you for shopping together!
                </div>
                <button class="print-button" type="button" onclick="window.print()">
                    Print / Save as PDF
                </button>
            </div>

            <script>
                window.addEventListener("load", function() {
                    window.focus();
                    window.print();
                }, { once: true });
            <\/script>
        </body>
        </html>
    `);

    receiptWindow.document.close();
}