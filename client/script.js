const API_URL = '/api/orders';

const ordersTable = document.getElementById('ordersTable');
const orderCount = document.getElementById('orderCount');

const orderForm = document.getElementById('orderForm');

const activityFeed = document.getElementById('activityFeed');
const clearFeedBtn = document.getElementById('clearFeed');

const connectionStatus = document.getElementById('connectionStatus');

const updateModal = document.getElementById('updateModal');
const updateForm = document.getElementById('updateForm');
const cancelUpdateBtn = document.getElementById('cancelUpdate');

let currentEditId = null;


// websocket connection
const socket = io();

socket.on('connect', () => {
  console.log('WebSocket connected');

  setConnectionStatus('connected', 'Connected');
});

socket.on('disconnect', () => {
  console.log('WebSocket disconnected');

  setConnectionStatus('disconnected', 'Disconnected');
});

socket.on('welcome', (data) => {
  console.log(data.message);
});


// realtime updates from postgres LISTEN/NOTIFY
socket.on('order_update', (payload) => {
  console.log('Realtime update:', payload.operation);

  addFeedItem(payload);

  // refresh table data
  fetchOrders();
});


function setConnectionStatus(state, text) {
  connectionStatus.className = `connection-status ${state}`;

  connectionStatus.querySelector('.status-text').textContent = text;
}


// get all orders
async function fetchOrders() {
  try {
    const res = await fetch(API_URL);

    const orders = await res.json();

    renderOrders(orders);

  } catch (err) {
    console.error('Error fetching orders:', err);
  }
}


// create order
async function createOrder(data) {

  try {

    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();

      alert(err.error || 'Failed to create order');
    }

  } catch (err) {

    console.error('Error creating order:', err);

    alert('Failed to create order');
  }
}


// update order
async function updateOrder(id, data) {

  try {

    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();

      alert(err.error || 'Failed to update order');
    }

  } catch (err) {

    console.error('Error updating order:', err);

    alert('Failed to update order');
  }
}


// delete order
async function deleteOrder(id) {

  if (!confirm(`Delete order #${id}?`)) {
    return;
  }

  try {

    const res = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });

    if (!res.ok) {
      const err = await res.json();

      alert(err.error || 'Failed to delete order');
    }

  } catch (err) {

    console.error('Error deleting order:', err);

    alert('Failed to delete order');
  }
}


// render orders table
function renderOrders(orders) {

  orderCount.textContent =
    `${orders.length} order${orders.length !== 1 ? 's' : ''}`;

  if (orders.length === 0) {

    ordersTable.innerHTML = `
      <tr class="empty-row">
        <td colspan="6">
          No orders available
        </td>
      </tr>
    `;

    return;
  }

  ordersTable.innerHTML = orders.map(order => `
    <tr data-id="${order.id}">

      <td>#${order.id}</td>

      <td>${escapeHtml(order.customer_name)}</td>

      <td>${escapeHtml(order.product_name)}</td>

      <td>
        <span class="status-badge status-${order.status}">
          ${order.status}
        </span>
      </td>

      <td>${formatTime(order.updated_at)}</td>

      <td>

        <button 
          class="action-btn btn-edit"
          onclick="openEditModal(
            ${order.id},
            '${escapeAttr(order.customer_name)}',
            '${escapeAttr(order.product_name)}',
            '${order.status}'
          )"
        >
          Edit
        </button>

        <button 
          class="action-btn btn-delete"
          onclick="deleteOrder(${order.id})"
        >
          Delete
        </button>

      </td>

    </tr>
  `).join('');
}


// activity feed updates
function addFeedItem(payload) {

  const emptyMsg = activityFeed.querySelector('.feed-empty');

  if (emptyMsg) {
    emptyMsg.remove();
  }

  const item = document.createElement('div');

  item.className = `feed-item ${payload.operation}`;

  const operationText = {
    INSERT: 'Order Created',
    UPDATE: 'Order Updated',
    DELETE: 'Order Deleted',
  };

  item.innerHTML = `
    <div class="feed-op">
      ${operationText[payload.operation] || payload.operation}
    </div>

    <div class="feed-detail">
      #${payload.data.id} —
      ${escapeHtml(payload.data.customer_name)} —
      ${escapeHtml(payload.data.product_name)}

      ${
        payload.data.status
          ? `<span class="status-badge status-${payload.data.status}" style="margin-left:6px">
              ${payload.data.status}
            </span>`
          : ''
      }
    </div>

    <div class="feed-time">
      ${new Date().toLocaleTimeString()}
    </div>
  `;

  activityFeed.prepend(item);


  // keep feed small
  while (activityFeed.children.length > 50) {
    activityFeed.lastChild.remove();
  }


  // highlight updated row
  const row = document.querySelector(
    `tr[data-id="${payload.data.id}"]`
  );

  if (row) {

    row.classList.remove('row-flash');

    void row.offsetWidth;

    row.classList.add('row-flash');
  }
}


// open update modal
function openEditModal(id, customer, product, status) {

  currentEditId = id;

  document.getElementById('modalOrderId').textContent = `#${id}`;

  document.getElementById('updateCustomer').value = customer;

  document.getElementById('updateProduct').value = product;

  document.getElementById('updateStatus').value = status;

  updateModal.classList.add('active');
}


// close modal
function closeEditModal() {

  updateModal.classList.remove('active');

  currentEditId = null;
}


// create order form submit
orderForm.addEventListener('submit', async (e) => {

  e.preventDefault();

  await createOrder({
    customer_name: document.getElementById('customerName').value.trim(),

    product_name: document.getElementById('productName').value.trim(),

    status: document.getElementById('orderStatus').value,
  });

  orderForm.reset();
});


// update order submit
updateForm.addEventListener('submit', async (e) => {

  e.preventDefault();

  if (!currentEditId) {
    return;
  }

  await updateOrder(currentEditId, {
    customer_name: document.getElementById('updateCustomer').value.trim(),

    product_name: document.getElementById('updateProduct').value.trim(),

    status: document.getElementById('updateStatus').value,
  });

  closeEditModal();
});


// cancel update
cancelUpdateBtn.addEventListener('click', closeEditModal);


// close modal when clicking outside
updateModal.addEventListener('click', (e) => {

  if (e.target === updateModal) {
    closeEditModal();
  }
});


// clear feed
clearFeedBtn.addEventListener('click', () => {

  activityFeed.innerHTML = `
    <div class="feed-empty">
      Waiting for updates...
    </div>
  `;
});


// helper functions
function escapeHtml(str) {

  const div = document.createElement('div');

  div.textContent = str;

  return div.innerHTML;
}


function escapeAttr(str) {

  return str
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"');
}


function formatTime(timestamp) {

  const date = new Date(timestamp);

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}


// initial load
fetchOrders();