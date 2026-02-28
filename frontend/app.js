const API_BASE = "http://localhost:8080/api";

// --- Auth State Logic ---
let jwtToken = localStorage.getItem('token');
let userRole = localStorage.getItem('role');

function checkAuthState() {
    if(!jwtToken) {
        document.getElementById('login-screen').classList.add('active');
        document.getElementById('main-app').style.display = 'none';
    } else {
        document.getElementById('login-screen').classList.remove('active');
        document.getElementById('register-screen').classList.remove('active');
        document.getElementById('main-app').style.display = 'flex';
        applyRoleRestrictions();
        fetchRooms();
    }
}

function applyRoleRestrictions() {
    const isAdmin = userRole === 'ROLE_ADMIN';
    const addBtn = document.getElementById('add-room-btn');
    if(addBtn) addBtn.style.display = isAdmin ? 'inline-flex' : 'none';
}

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${jwtToken}`
    };
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    jwtToken = null; userRole = null;
    checkAuthState();
}

// Logins & Registration Handlers
document.getElementById('toggle-register').addEventListener('click', () => {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('register-screen').classList.add('active');
});

document.getElementById('toggle-login').addEventListener('click', () => {
    document.getElementById('register-screen').classList.remove('active');
    document.getElementById('login-screen').classList.add('active');
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        username: document.getElementById('login-username').value,
        password: document.getElementById('login-password').value
    };
    try {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)
        });
        if(res.ok) {
            const data = await res.json();
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            jwtToken = data.token; userRole = data.role;
            document.getElementById('welcome-msg').innerText = `Welcome, ${payload.username}`;
            checkAuthState();
        } else {
            showToast('Invalid credentials', 'error');
        }
    } catch(err) { showToast('Login failed', 'error'); }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        username: document.getElementById('reg-username').value,
        password: document.getElementById('reg-password').value
    };
    const role = document.getElementById('reg-role').value;
    try {
        const res = await fetch(`${API_BASE}/auth/register?role=${role}`, {
            method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)
        });
        if(res.ok) {
            showToast('Registration successful! Please login.');
            document.getElementById('toggle-login').click();
        } else {
            showToast('Registration failed', 'error');
        }
    } catch(err) { showToast('Connection failed', 'error'); }
});

// --- UI Navigation Logic ---
document.querySelectorAll(".nav-links li").forEach((item) => {
  item.addEventListener("click", (e) => {
    // Change active tab style
    document
      .querySelectorAll(".nav-links li")
      .forEach((li) => li.classList.remove("active"));
    e.currentTarget.classList.add("active");

    // Change view
    const targetViewId = e.currentTarget.getAttribute("data-tab");
    document.querySelectorAll(".view-section").forEach((section) => {
      section.classList.remove("active");
    });
    document.getElementById(targetViewId).classList.add("active");
    document.getElementById("page-title").innerText = e.currentTarget.innerText;

    // Fetch data based on tab
    if (targetViewId === "rooms-view") fetchRooms();
    if (targetViewId === "analytics-view") fetchAnalytics();
  });
});

// --- Toast Notifications ---
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.innerText = message;
  toast.className = `toast show ${type}`;
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// --- Rooms Logic ---
async function fetchRooms() {
  try {
    const response = await fetch(`${API_BASE}/rooms`, { headers: getHeaders() });
    const rooms = await response.json();

    const grid = document.getElementById("rooms-grid");
    grid.innerHTML = "";
    
    const isAdmin = userRole === 'ROLE_ADMIN';

    rooms.forEach((room) => {
      const card = document.createElement("div");
      card.className = `room-card ${room.status}`;
      
      let adminActions = '';
      if(isAdmin) {
          adminActions = `
            <div style="margin-top:12px; display:flex; gap:8px;">
                <button class="btn btn-primary" style="padding:4px 8px; font-size:0.75rem;" onclick='openEditModal(${JSON.stringify(room).replace(/'/g, "&#39;")})'>Edit</button>
                <button class="btn btn-secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="deleteRoom(${room.id})">Delete</button>
            </div>
          `;
      }

      const imgHtml = room.photoUrl 
        ? `<div class="room-photo"><img src="${room.photoUrl}" alt="Room ${room.roomNumber}" /></div>` 
        : '<div class="room-photo placeholder"><span>No Photo</span></div>';

      card.innerHTML = `
                ${imgHtml}
                <div class="room-header" style="margin-top: 16px;">
                    <span class="room-number">Room ${room.roomNumber}</span>
                    <span class="badge ${room.status}">${room.status}</span>
                </div>
                <div class="room-details">
                    <span><span class="badge type">${room.roomType}</span></span>
                    <span>Capacity: ${room.capacity} Guests</span>
                </div>
                <div class="room-price">$${room.basePrice.toFixed(2)} / night</div>
                ${adminActions}
            `;
      grid.appendChild(card);
    });
  } catch (error) {
    showToast("Failed to fetch rooms", "error");
  }
}

// Admin Action: Delete Room
async function deleteRoom(id) {
    if(!confirm("Are you sure you want to delete this room?")) return;
    try {
        const response = await fetch(`${API_BASE}/rooms/${id}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        if(response.ok) {
            showToast("Room deleted successfully");
            fetchRooms();
        } else {
            showToast("Failed to delete room", "error");
        }
    } catch(err) { showToast('Connection failed', 'error'); }
}

// --- Add Room Modal Logic ---
function showAddRoomModal() {
  document.getElementById("addRoomModal").classList.add("show");
}

function closeModal() {
  document.getElementById("addRoomModal").classList.remove("show");
  document.getElementById("add-room-form").reset();
}

document
  .getElementById("add-room-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      roomNumber: document.getElementById("new-roomNumber").value,
      roomType: document.getElementById("new-roomType").value,
      capacity: parseInt(document.getElementById("new-capacity").value),
      basePrice: parseFloat(document.getElementById("new-basePrice").value),
      status: document.getElementById("new-status").value,
      photoUrl: document.getElementById("new-photoUrl").value,
    };

    try {
      const response = await fetch(`${API_BASE}/rooms`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        showToast("Room added successfully!");
        closeModal();
        fetchRooms();
      } else {
        const error = await response.json();
        showToast(error.error || "Validation error", "error");
      }
    } catch (error) {
      showToast("Connection failed", "error");
    }
  });

// --- Edit Room Modal Logic ---
function openEditModal(room) {
    document.getElementById("edit-roomId").value = room.id;
    document.getElementById("edit-roomNumber").value = room.roomNumber;
    document.getElementById("edit-roomType").value = room.roomType;
    document.getElementById("edit-capacity").value = room.capacity;
    document.getElementById("edit-basePrice").value = room.basePrice;
    document.getElementById("edit-status").value = room.status;
    document.getElementById("edit-photoUrl").value = room.photoUrl || "";
    document.getElementById("editRoomModal").classList.add("show");
}

function closeEditModal() {
    document.getElementById("editRoomModal").classList.remove("show");
    document.getElementById("edit-room-form").reset();
}

document.getElementById("edit-room-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("edit-roomId").value;
    const payload = {
        roomNumber: document.getElementById("edit-roomNumber").value,
        roomType: document.getElementById("edit-roomType").value,
        capacity: parseInt(document.getElementById("edit-capacity").value),
        basePrice: parseFloat(document.getElementById("edit-basePrice").value),
        status: document.getElementById("edit-status").value,
        photoUrl: document.getElementById("edit-photoUrl").value,
    };

    try {
        const response = await fetch(`${API_BASE}/rooms/${id}`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });

        if (response.ok) {
            showToast("Room updated successfully!");
            closeEditModal();
            fetchRooms();
        } else {
            const error = await response.json();
            showToast(error.error || "Validation error", "error");
        }
    } catch (error) {
        showToast("Connection failed", "error");
    }
});

// --- Booking Logic ---
document
  .getElementById("availability-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const checkIn = document.getElementById("checkIn").value;
    const checkOut = document.getElementById("checkOut").value;
    const guests = document.getElementById("guests").value;

    if (new Date(checkOut) <= new Date(checkIn)) {
      showToast("Check-out must be after check-in", "error");
      return;
    }

    try {
      // Fetch all available rooms for the dates
      const response = await fetch(
        `${API_BASE}/rooms/available?checkIn=${checkIn}&checkOut=${checkOut}`,
        { headers: getHeaders() }
      );
      const rooms = await response.json();

      // Filter by capacity
      const suitableRooms = rooms.filter((r) => r.capacity >= guests);

      const listContainer = document.getElementById("availability-list");
      listContainer.innerHTML = "";
      document.getElementById("available-rooms").style.display = "block";

      if (suitableRooms.length === 0) {
        listContainer.innerHTML =
          '<p style="color:var(--text-muted)">No rooms available for these dates and guest count.</p>';
        return;
      }

      suitableRooms.forEach((room) => {
        const item = document.createElement("div");
        item.className = "booking-result-card";
        
        const imgDisplay = room.photoUrl 
            ? `<img src="${room.photoUrl}" alt="Room ${room.roomNumber}" />` 
            : `<span style="font-size: 0.9rem; color:var(--text-muted)">No Photo</span>`;
            
        item.innerHTML = `
            <div class="booking-result-img">
                ${imgDisplay}
            </div>
            <div class="booking-result-content">
                <div class="booking-result-header">
                    <div>
                        <div class="booking-result-title">Room ${room.roomNumber}</div>
                        <span class="badge type" style="margin-top:8px; display:inline-block;">${room.roomType}</span>
                    </div>
                </div>
                <div style="flex:1; color: var(--text-muted); font-size: 0.95rem; margin-top: 16px; line-height: 1.6;">
                    <div>✓ Capacity for ${room.capacity} Guests</div>
                    <div>✓ Free Cancellation available globally</div>
                    <div>✓ Instant Confirmation upon reservation</div>
                    <div style="color: #10b981; font-weight: 500; margin-top: 4px;">Only a few rooms left on your dates!</div>
                </div>
            </div>
            <div class="booking-result-price-area">
                <div>
                  <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 4px;">Price for 1 night</div>
                  <div class="booking-result-price">$${room.basePrice.toFixed(2)}</div>
                </div>
                <button class="btn btn-primary" style="width: 100%; padding: 12px 0;" onclick='previewBooking(${JSON.stringify(room).replace(/'/g, "&#39;")}, "${checkIn}", "${checkOut}", ${guests})'>Reserve Now</button>
            </div>
        `;
        listContainer.appendChild(item);
      });
    } catch (error) {
      showToast("Failed to check availability", "error");
    }
  });

let currentBookingPayload = null;

function previewBooking(room, checkIn, checkOut, guests) {
    currentBookingPayload = {
        roomId: room.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        guestCount: parseInt(guests)
    };
    
    const datesText = `${checkIn} to ${checkOut}`;
    
    const imgHtml = room.photoUrl 
        ? `<img src="${room.photoUrl}" />`
        : `<div style="background:#f1f5f9; width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#94a3b8; font-size: 1.2rem;">No Photo Available</div>`;

    document.getElementById("booking-preview-content").innerHTML = `
        <div class="booking-preview-hero">
            <span class="close-btn" onclick="closeConfirmBookingModal()" style="position:absolute; top:16px; right:16px; z-index: 10; background:rgba(255,255,255,0.9); border-radius:50%; width:32px; height:32px; display:flex; align-items:center; justify-content:center; cursor:pointer; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.2);">&times;</span>
            ${imgHtml}
        </div>
        <div class="booking-preview-details">
            <h2 style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
              Room ${room.roomNumber} 
              <span class="badge type">${room.roomType}</span>
            </h2>
            <div style="margin-bottom:24px; color:var(--text-muted); font-size:1rem; line-height:1.5;">
                <strong>Dates:</strong> ${datesText}<br/>
                <strong>Guests:</strong> ${guests}
            </div>
            
            <div style="background: var(--bg-color); padding:16px; border-radius:8px; margin-bottom: 24px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                    <span>Base Rate</span>
                    <span>$${room.basePrice.toFixed(2)} / night</span>
                </div>
                <div style="display:flex; justify-content:space-between; font-weight:bold; color:var(--text-main); border-top:1px solid rgba(0,0,0,0.1); padding-top:12px; margin-top:12px;">
                    <span>Estimated Total</span>
                    <span>Calculated at checkout</span>
                </div>
            </div>
            
            <button class="btn btn-primary full-width" onclick="submitBooking()" style="height: 50px; font-size: 1.1rem;">Confirm Reservation</button>
        </div>
    `;
    
    document.getElementById("confirmBookingModal").classList.add("show");
}

function closeConfirmBookingModal() {
    document.getElementById("confirmBookingModal").classList.remove("show");
    currentBookingPayload = null;
}

async function submitBooking() {
  if(!currentBookingPayload) return;
  const payload = currentBookingPayload;

  try {
    const response = await fetch(`${API_BASE}/bookings`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const data = await response.json();
      showToast(`Booking Created! Total: $${data.totalPrice.toFixed(2)}`);
      closeConfirmBookingModal();
      document.getElementById("available-rooms").style.display = "none";
      document.getElementById("availability-form").reset();
    } else {
      const error = await response.json();
      showToast(error.error || "Failed to book room", "error");
    }
  } catch (error) {
    showToast("Connection failed", "error");
  }
}

// --- Analytics Logic ---
async function fetchAnalytics() {
  try {
    // Fetch Occupancy
    const occRes = await fetch(`${API_BASE}/analytics/occupancy`, { headers: getHeaders() });
    const occData = await occRes.json();

    const topList = document.getElementById("top-booked-list");
    topList.innerHTML = "";
    occData.topBooked.forEach((item) => {
      const room = item[0];
      const count = item[1];
      const thumb = room.photoUrl ? `<img src="${room.photoUrl}" class="analytic-thumb" />` : `<div class="analytic-thumb placeholder" style="font-size:10px;"></div>`;
      topList.innerHTML += `<li><div style="display:flex; align-items:center; gap:8px;">${thumb} <span>Room ${room.roomNumber} (${room.roomType})</span></div> <strong>${count} bookings</strong></li>`;
    });

    const leastList = document.getElementById("least-booked-list");
    leastList.innerHTML = "";
    occData.leastBooked.forEach((item) => {
      const room = item[0];
      const count = item[1];
      const thumb = room.photoUrl ? `<img src="${room.photoUrl}" class="analytic-thumb" />` : `<div class="analytic-thumb placeholder" style="font-size:10px;"></div>`;
      leastList.innerHTML += `<li><div style="display:flex; align-items:center; gap:8px;">${thumb} <span>Room ${room.roomNumber} (${room.roomType})</span></div> <strong>${count} bookings</strong></li>`;
    });

    // Fetch Status Summary
    const statRes = await fetch(`${API_BASE}/rooms/status-summary`, { headers: getHeaders() });
    const statData = await statRes.json();
    const statList = document.getElementById("status-summary");
    statList.innerHTML = "";
    statData.forEach((item) => {
      const status = item[0];
      const count = item[1];
      statList.innerHTML += `<li><span class="badge ${status}">${status}</span> <strong>${count} rooms</strong></li>`;
    });
  } catch (error) {
    showToast("Failed to fetch analytics", "error");
  }
}

// Init
checkAuthState();
