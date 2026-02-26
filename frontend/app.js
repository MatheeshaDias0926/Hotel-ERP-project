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

      let imageHtml = '';
      if(room.imageUrl) {
          imageHtml = `<img src="${room.imageUrl}" alt="Room ${room.roomNumber}" class="room-image" />`;
      } else {
          imageHtml = `<img src="https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=1000" alt="Placeholder" class="room-image" />`;
      }

      card.innerHTML = `
                ${imageHtml}
                <div class="room-header">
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
      imageUrl: document.getElementById("new-imageUrl").value || null,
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
    document.getElementById("edit-imageUrl").value = room.imageUrl || '';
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
        imageUrl: document.getElementById("edit-imageUrl").value || null,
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
        item.className = "search-result-card";
        
        const thumbUrl = room.imageUrl || "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=800";
        
        item.innerHTML = `
                <img src="${thumbUrl}" alt="Room ${room.roomNumber}" class="search-result-image" />
                <div class="search-result-content">
                    <div class="search-result-header">
                        <div>
                            <div class="search-result-title">Room ${room.roomNumber} - ${room.roomType}</div>
                            <div style="color: var(--text-muted); font-size:0.9rem; margin-bottom: 12px;">
                                🛏️ Sleeps up to ${room.capacity}
                            </div>
                            <ul style="color: var(--text-muted); font-size:0.875rem; margin-left:16px; line-height:1.6;">
                                <li>Free High-Speed WiFi</li>
                                <li>Air Conditioning</li>
                                <li>En-suite Bathroom</li>
                            </ul>
                        </div>
                        <div class="search-result-price-area">
                            <span style="font-size:0.8rem; color:var(--text-muted);">per night</span><br/>
                            <span class="search-result-price">$${room.basePrice.toFixed(2)}</span>
                            <div style="margin-top: 16px;">
                                <button class="btn btn-primary full-width" onclick="prepareBooking('${encodeURIComponent(JSON.stringify(room))}', '${checkIn}', '${checkOut}', ${guests})">
                                    Reserve
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        listContainer.appendChild(item);
      });
    } catch (error) {
      showToast("Failed to check availability", "error");
    }
  });

let pendingBooking = null;

function prepareBooking(roomStr, checkIn, checkOut, guests) {
    const room = JSON.parse(decodeURIComponent(roomStr));
    pendingBooking = { roomId: room.id, checkIn, checkOut, guests };
    
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const nights = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 3600 * 24));
    
    const imageHtml = room.imageUrl 
        ? `<img src="${room.imageUrl}" class="confirm-preview-image" />`
        : `<img src="https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=1000" class="confirm-preview-image" />`;

    document.getElementById("confirm-booking-content").innerHTML = `
        ${imageHtml}
        <h3>Room ${room.roomNumber} - <span class="badge type">${room.roomType}</span></h3>
        <p style="margin: 8px 0; color: var(--text-muted);">Capacity: ${room.capacity} Guests</p>
        <div style="background: var(--bg-color); padding: 16px; border-radius: 8px; margin-top: 16px;">
            <p style="margin-bottom: 4px;"><strong>Check-In:</strong> ${checkIn}</p>
            <p style="margin-bottom: 4px;"><strong>Check-Out:</strong> ${checkOut}</p>
            <p style="margin-bottom: 4px;"><strong>Guests:</strong> ${guests}</p>
            <p style="margin-bottom: 4px;"><strong>Stay:</strong> ${nights} Night(s)</p>
            <hr style="margin: 12px 0; border: none; border-top: 1px solid var(--border-color);"/>
            <p style="font-size:1.2rem;"><strong>Estimated Total:</strong> ~$${(room.basePrice * nights).toFixed(2)}</p>
            <p style="font-size:0.8rem; color: var(--text-muted);">(Note: Final price applies any weekend surcharges)</p>
        </div>
    `;
    
    document.getElementById("confirmBookingModal").classList.add("show");
}

function closeConfirmModal() {
    document.getElementById("confirmBookingModal").classList.remove("show");
    pendingBooking = null;
}

document.getElementById("confirm-booking-btn").addEventListener("click", async () => {
    if(!pendingBooking) return;
    
    const payload = {
        roomId: pendingBooking.roomId,
        checkInDate: pendingBooking.checkIn,
        checkOutDate: pendingBooking.checkOut,
        guestCount: parseInt(pendingBooking.guests),
    };

    try {
        const response = await fetch(`${API_BASE}/bookings`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });

        if (response.ok) {
            const data = await response.json();
            showToast(`Booking Confirmed! Final Total: $${data.totalPrice.toFixed(2)}`);
            document.getElementById("available-rooms").style.display = "none";
            document.getElementById("availability-form").reset();
            closeConfirmModal();
        } else {
            const error = await response.json();
            showToast(error.error || "Failed to book room", "error");
        }
    } catch (error) {
        showToast("Connection failed", "error");
    }
});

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
      topList.innerHTML += `<li><span>Room ${room.roomNumber} (${room.roomType})</span> <strong>${count} bookings</strong></li>`;
    });

    const leastList = document.getElementById("least-booked-list");
    leastList.innerHTML = "";
    occData.leastBooked.forEach((item) => {
      const room = item[0];
      const count = item[1];
      leastList.innerHTML += `<li><span>Room ${room.roomNumber} (${room.roomType})</span> <strong>${count} bookings</strong></li>`;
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
