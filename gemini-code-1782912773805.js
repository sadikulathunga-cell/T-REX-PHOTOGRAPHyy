const yearNode = document.getElementById("year");
console.log('script loaded with global syncing mechanics');
const loginForm = document.getElementById("login-form");
const loginNameInput = document.getElementById("login-name");
const loginPhoneInput = document.getElementById("login-phone");
const loginPasswordInput = document.getElementById("login-password");
const rememberPasswordInput = document.getElementById("remember-password");
const togglePasswordButton = document.getElementById("toggle-password");
const authLoginBtn = document.getElementById("auth-login");
const authRegisterBtn = document.getElementById("auth-register");
const loginNameField = document.querySelector(".auth-name-field");
const loginCopy = document.getElementById("login-copy");
const otpPanel = document.getElementById("otp-panel");
const otpMessage = document.getElementById("otp-message");
const otpCodeInput = document.getElementById("otp-code");
const verifyOtpBtn = document.getElementById("verify-otp");
const resendOtpBtn = document.getElementById("resend-otp");
const loginStatusNode = document.getElementById("login-status");
const toastNode = document.getElementById("toast");
const loginScreen = document.getElementById("login-screen");
const loginBtn = document.getElementById("login-btn");
const loginSubmitButton = document.getElementById("login-submit");
const logoutBtn = document.getElementById("logout-btn");
const userDisplay = document.getElementById("user-display");
const detailsForm = document.getElementById("details-form-element");
const detailsStatus = document.getElementById("details-status");
const photographerSearchInput = document.getElementById("photographer-search");
const photographerList = document.getElementById("photographer-list-container");
const photographerDetail = document.getElementById("photographer-detail");
const photographerAvatarInput = document.getElementById("photographer-avatar-input");
const photosInput = document.getElementById("photos");
const adminPostForm = document.getElementById("admin-post-form");
const postTextInput = document.getElementById("post-text");
const postMediaInput = document.getElementById("post-media");
const adminFeed = document.getElementById("admin-feed");
const viewProfileTitle = document.getElementById("view-profile-title");
const viewProfileSummary = document.getElementById("view-profile-summary");
const viewProfileMediaHistory = document.getElementById("view-profile-media-history");
const viewProfileFeed = document.getElementById("view-profile-feed");
const backToPhotographersButton = document.getElementById("back-to-photographers");
const adminTab = document.querySelector(".tab-link[data-screen='admin']");
const submitterNameNode = document.getElementById("submitter-name");
const submitterLocationNode = document.getElementById("submitter-location");
const submitterDeviceNode = document.getElementById("submitter-device");
const submitterPackagesNode = document.getElementById("submitter-packages");
const submitterContactNode = document.getElementById("submitter-contact");
const submitterCopy = document.getElementById("submitter-copy");
const viewPhotographersButton = document.getElementById("view-photographers-btn");
const updateDetailsButton = document.getElementById("update-details-btn");
const tabLinks = document.querySelectorAll(".tab-link");
const detailsTab = document.querySelector(".tab-link[data-screen='details']");
const startUpdateButton = document.getElementById("start-update-btn");
const screenLinks = document.querySelectorAll(".screen-link");
const screens = document.querySelectorAll(".interface-screen");

const STORAGE_ACTIVE = "trex-active-user";
const supabase = window.supabaseClient;

let authMode = "login";
let pendingRegistration = null;
let currentOtp = null;
let lastSubmitter = null;
let currentPhotographerIndex = 0;
let adminPosts = [];
let editingPostId = null;
let editingProfileDetails = false;
let photographers = [];
let currentUser = null;

if (yearNode) {
  yearNode.textContent = new Date().getFullYear();
}

// --- GLOBAL DATABASE REPLACEMENTS FOR LOCALSTORAGE ---
async function getStoredUsers() {
  try {
    const { data, error } = await supabase.from('users').select('*');
    if (error) throw error;
    const userMap = {};
    if (data) {
      data.forEach(u => { userMap[u.phone] = u; });
    }
    return userMap;
  } catch (err) {
    console.error("Cloud User Fetch Error: ", err);
    return {};
  }
}

async function saveUserToCloud(phone, name, password, rememberPassword) {
  try {
    await supabase.from('users').upsert({
      phone, name, password, rememberPassword
    });
  } catch (err) {
    console.error("Cloud registration sync issue:", err);
  }
}

async function syncPhotographersFromCloud() {
  try {
    const { data, error } = await supabase.from('photographers').select('*');
    if (error) throw error;
    if (data && data.length) {
      photographers = data;
    } else {
      photographers = [
        {
          name: "Asha Menon", location: "Kochi", device: "Canon EOS R6", packages: "Wedding, Portrait",
          contact: "+91 98765 43210", avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=320&q=80",
          summary: "Warm cinematic portraits with a natural storytelling style.", isOwner: false, ownerPhone: null
        },
        {
          name: "Ravi Sharma", location: "Jaipur", device: "Sony A7 IV", packages: "Travel, Event",
          contact: "+91 91234 56789", avatar: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=320&q=80",
          summary: "Bold travel photography with vibrant colors and motion.", isOwner: false, ownerPhone: null
        }
      ];
      for (const p of photographers) {
        await supabase.from('photographers').upsert(p);
      }
    }
  } catch (err) {
    console.error("Cloud profiles out of sync:", err);
  }
}

async function savePhotographerToCloud(person) {
  try {
    await supabase.from('photographers').upsert(person);
  } catch (err) {
    console.error("Failed to save photographer card globally:", err);
  }
}

async function deletePhotographerFromCloud(name) {
  try {
    await supabase.from('photographers').delete().eq('name', name);
  } catch (err) {
    console.error("Failed cloud deletion trigger:", err);
  }
}

async function syncPostsFromCloud() {
  try {
    const { data, error } = await supabase.from('posts').select('*');
    if (error) throw error;
    adminPosts = data || [];
  } catch (err) {
    console.error("Error reading community updates feed:", err);
  }
}

async function savePostToCloud(post) {
  try {
    await supabase.from('posts').upsert(post);
  } catch (err) {
    console.error("Failed cloud layout deployment:", err);
  }
}

async function deletePostFromCloud(postId) {
  try {
    await supabase.from('posts').delete().eq('id', postId);
  } catch (err) {
    console.error("Post deletion failure across client networks:", err);
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

function setActiveUser(phone) {
  localStorage.setItem(STORAGE_ACTIVE, phone);
}

function getActiveUser() {
  return localStorage.getItem(STORAGE_ACTIVE);
}

function clearActiveUser() {
  localStorage.removeItem(STORAGE_ACTIVE);
}

function updateUserDisplay(userName, phone) {
  if (!userDisplay) return;
  if (userName && phone) {
    userDisplay.textContent = `${userName} (${phone})`;
    if (logoutBtn) logoutBtn.removeAttribute("hidden");
    if (loginBtn) loginBtn.setAttribute("hidden", "true");
  } else {
    userDisplay.textContent = "";
    if (logoutBtn) logoutBtn.setAttribute("hidden", "true");
    if (loginBtn) loginBtn.removeAttribute("hidden");
  }
}

function showSite() {
  if (loginScreen) loginScreen.hidden = true;
  if (adminTab) adminTab.classList.remove("hidden");
  updateUserDisplay((currentUser && currentUser.name) || "", (currentUser && currentUser.phone) || "");
  switchScreen("home");
  if (window.location.hash !== "#home") {
    window.location.hash = "#home";
  }
}

function hideOtpPanel() {
  if (!otpPanel) return;
  otpPanel.hidden = true;
  if (otpCodeInput) otpCodeInput.value = "";
  pendingRegistration = null;
  currentOtp = null;
}

function setAuthMode(mode) {
  authMode = mode;
  if (authLoginBtn) authLoginBtn.classList.toggle("active", mode === "login");
  if (authRegisterBtn) authRegisterBtn.classList.toggle("active", mode === "register");
  if (loginNameField) loginNameField.hidden = mode === "login";
  if (loginForm) {
    const submitButton = loginForm.querySelector("button[type='submit']");
    if (submitButton) {
      submitButton.textContent = mode === "login" ? "Continue to login" : "Continue to register";
    }
  }
  if (loginCopy) {
    loginCopy.textContent = mode === "login"
      ? "Existing numbers log in instantly. Enter phone and password."
      : "New numbers register with OTP verification. Enter your details to receive the code.";
  }
  hideOtpPanel();
  setLoginStatus("You must sign in before using the site.", "info");
}

function startOtpVerification(phone) {
  currentOtp = Math.floor(100000 + Math.random() * 900000).toString();
  if (otpPanel) otpPanel.hidden = false;
  if (otpMessage) otpMessage.textContent = `OTP sent to ${phone}. Use code ${currentOtp} to complete registration.`;
  setLoginStatus(`OTP sent to ${phone}.`, "info");
  console.log(`OTP for ${phone}: ${currentOtp}`);
}

function showLogin(message = "You must sign in before using the site.", type = "info") {
  setAuthMode("login");
  if (loginScreen) loginScreen.hidden = false;
  if (adminTab) adminTab.classList.add("hidden");
  if (loginBtn) loginBtn.hidden = true;
  if (logoutBtn) logoutBtn.hidden = true;
  hideOtpPanel();
  if (loginForm) loginForm.reset();
  if (message) setLoginStatus(message, type);
  updateUserDisplay("", "");
}

function setLoginStatus(message, type = "info") {
  if (!loginStatusNode) return;
  loginStatusNode.textContent = message;
  loginStatusNode.className = "auth-status";
  if (type === "success") {
    loginStatusNode.classList.add("success");
  } else if (type === "error") {
    loginStatusNode.classList.add("error");
  }
}

function showToast(message, type = "info") {
  if (!toastNode) return;
  toastNode.textContent = message;
  toastNode.className = `toast ${type}`;
  toastNode.hidden = false;
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => {
    if (toastNode) toastNode.hidden = true;
  }, 3000);
}

// Global Cloud Initialization Sequence
async function initializeGlobalApplication() {
  await syncPhotographersFromCloud();
  await syncPostsFromCloud();

  const activePhone = getActiveUser();
  if (activePhone) {
    const users = await getStoredUsers();
    const saved = users[activePhone];
    if (saved) {
      currentUser = { name: saved.name, phone: activePhone };
      showSite();
    }
  }
  renderPhotographers();
  renderProfilePage();
}
initializeGlobalApplication();

setAuthMode("login");

function switchScreen(screenId) {
  screens.forEach((screen) => {
    screen.classList.toggle("active", screen.id === `screen-${screenId}`);
  });

  tabLinks.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.screen === screenId);
  });
}

tabLinks.forEach((tab) => {
  tab.addEventListener("click", async (event) => {
    event.preventDefault();
    if (tab.dataset.screen === "admin") {
      openEditableProfileScreen();
      return;
    }
    await syncPhotographersFromCloud();
    switchScreen(tab.dataset.screen);
  });
});

screenLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (link.dataset.screen === "admin") {
      openEditableProfileScreen();
      return;
    }
    switchScreen(link.dataset.screen);
  });
});

if (startUpdateButton) {
  startUpdateButton.addEventListener("click", () => {
    if (detailsTab) detailsTab.classList.remove("hidden");
  });
}

async function handleAuthSubmit(event) {
  if (event) event.preventDefault();

  const name = loginNameInput && loginNameInput.value ? loginNameInput.value.trim() : "";
  const phone = loginPhoneInput && loginPhoneInput.value ? loginPhoneInput.value.trim() : "";
  const password = loginPasswordInput && loginPasswordInput.value ? loginPasswordInput.value : "";
  const rememberPassword = rememberPasswordInput ? rememberPasswordInput.checked : false;

  if (!phone || !password) {
    setLoginStatus("Phone and password are required.", "error");
    return;
  }

  if (!/^\+?[0-9\s()-]{7,20}$/.test(phone)) {
    setLoginStatus("Enter a valid phone number.", "error");
    return;
  }

  const users = await getStoredUsers();
  const existingUser = users[phone];

  if (authMode === "login") {
    if (!existingUser) {
      setLoginStatus("Number not registered. Switch to sign up.", "error");
      return;
    }
    if (existingUser.password !== password) {
      setLoginStatus("Incorrect password for this number.", "error");
      return;
    }
    existingUser.rememberPassword = rememberPassword;
    await saveUserToCloud(phone, existingUser.name, password, rememberPassword);
    currentUser = { name: existingUser.name, phone };
    setActiveUser(phone);
    setLoginStatus("Signed in successfully.", "success");
    showToast("Signed in successfully.", "success");
    showSite();
    return;
  }

  if (existingUser) {
    setLoginStatus("Number already registered. Switch to login.", "error");
    return;
  }

  if (!name) {
    setLoginStatus("Name is required for registration.", "error");
    return;
  }

  pendingRegistration = { name, phone, password, rememberPassword };
  startOtpVerification(phone);
}

if (loginForm) {
  loginForm.addEventListener("submit", handleAuthSubmit);
}

if (loginSubmitButton) {
  loginSubmitButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    handleAuthSubmit(event);
  });
}

if (togglePasswordButton) {
  togglePasswordButton.addEventListener("click", (event) => {
    event.preventDefault();
    if (!loginPasswordInput) return;
    const isPassword = loginPasswordInput.type === "password";
    loginPasswordInput.type = isPassword ? "text" : "password";
    togglePasswordButton.textContent = isPassword ? "Hide" : "Show";
  });
}

if (authLoginBtn) authLoginBtn.addEventListener("click", () => setAuthMode("login"));
if (authRegisterBtn) authRegisterBtn.addEventListener("click", () => setAuthMode("register"));

if (loginPhoneInput) {
  loginPhoneInput.addEventListener("blur", async () => {
    if (authMode !== "login" || !loginPhoneInput || !loginPasswordInput) return;
    const phone = loginPhoneInput.value.trim();
    const users = await getStoredUsers();
    const stored = users[phone];
    if (stored && stored.rememberPassword) {
      loginPasswordInput.value = stored.password;
      if (rememberPasswordInput) rememberPasswordInput.checked = true;
    }
  });
}

if (verifyOtpBtn) {
  verifyOtpBtn.addEventListener("click", async () => {
    const otp = otpCodeInput && otpCodeInput.value ? otpCodeInput.value.trim() : "";
    if (!pendingRegistration) {
      setLoginStatus("No registration pending. Start sign up again.", "error");
      return;
    }
    if (!otp || otp !== currentOtp) {
      setLoginStatus("OTP is incorrect. Check the code and try again.", "error");
      return;
    }

    await saveUserToCloud(pendingRegistration.phone, pendingRegistration.name, pendingRegistration.password, pendingRegistration.rememberPassword);
    currentUser = { name: pendingRegistration.name, phone: pendingRegistration.phone };
    setActiveUser(pendingRegistration.phone);
    setLoginStatus("Account created and signed in.", "success");
    showToast("Account created and signed in.", "success");
    hideOtpPanel();
    showSite();
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    clearActiveUser();
    currentUser = null;
    showLogin("You have been logged out.", "info");
  });
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSelectedPhotographer() {
  if (currentPhotographerIndex === null || currentPhotographerIndex === undefined) return null;
  return photographers[currentPhotographerIndex] || null;
}

function isCurrentUserProfile(person) {
  if (!person || !currentUser) return false;
  return person.ownerPhone === currentUser.phone || person.name === currentUser.name;
}

async function openEditableProfileScreen() {
  await syncPhotographersFromCloud();
  await syncPostsFromCloud();
  const ownerIndex = photographers.findIndex((person) => isCurrentUserProfile(person));
  if (ownerIndex >= 0) {
    currentPhotographerIndex = ownerIndex;
    renderPhotographers();
  }
  switchScreen("admin");
  renderProfilePage();
}

function getProfilePosts() {
  const currentPerson = getSelectedPhotographer();
  if (!currentPerson) return [];
  return adminPosts.filter((post) => post.author === currentPerson.name);
}

function renderProfileSummary() {
  if (!document.getElementById("profile-summary")) return;
  const person = getSelectedPhotographer();
  const profileTitle = document.getElementById("profile-title");
  if (profileTitle) {
    profileTitle.textContent = person ? `${person.name}'s profile` : "Photographer profile";
  }

  const summaryNode = document.getElementById("profile-summary");
  if (!person) {
    summaryNode.innerHTML = '<p class="auth-status">Choose a photographer from the list to open their profile.</p>';
    return;
  }

  summaryNode.innerHTML = `
    <div class="profile-summary-card">
      <div class="profile-summary-main">
        <div class="profile-summary-avatar-wrap">
          <img class="profile-summary-avatar" src="${person.avatar || 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=320&q=80'}" alt="${escapeHtml(person.name)}" />
          ${editingProfileDetails ? "" : `<button type="button" id="change-own-avatar-btn" class="btn secondary">Change photo</button>`}
        </div>
        <div>
          ${editingProfileDetails
            ? `
              <div class="profile-edit-form">
                <label for="profile-edit-name">Name</label>
                <input id="profile-edit-name" type="text" value="${escapeHtml(person.name)}" />
                <label for="profile-edit-location">Location</label>
                <input id="profile-edit-location" type="text" value="${escapeHtml(person.location)}" />
                <label for="profile-edit-device">Device</label>
                <input id="profile-edit-device" type="text" value="${escapeHtml(person.device)}" />
                <label for="profile-edit-packages">Packages</label>
                <input id="profile-edit-packages" type="text" value="${escapeHtml(person.packages)}" />
                <label for="profile-edit-contact">Contact</label>
                <input id="profile-edit-contact" type="text" value="${escapeHtml(person.contact)}" />
                <div class="admin-actions">
                  <button type="button" id="save-profile-btn" class="btn primary">Save</button>
                  <button type="button" id="cancel-profile-edit-btn" class="btn secondary">Cancel</button>
                </div>
              </div>
            `
            : `
              <h3>${escapeHtml(person.name)}</h3>
              <p><strong>Location:</strong> ${escapeHtml(person.location)}</p>
              <p><strong>Device:</strong> ${escapeHtml(person.device)}</p>
              <p><strong>Packages:</strong> ${escapeHtml(person.packages)}</p>
              <p><strong>Contact:</strong> ${escapeHtml(person.contact)}</p>
            `}
        </div>
      </div>
      <div class="profile-summary-actions">
        <div class="profile-summary-badge">${escapeHtml(person.location)}</div>
        ${editingProfileDetails ? "" : `
            <div class="admin-actions">
              <button type="button" id="edit-profile-btn" class="btn secondary">Edit details</button>
              <button type="button" id="delete-profile-btn" class="btn secondary">Delete profile</button>
            </div>
          `}
      </div>
    </div>
  `;
}

function renderProfileMediaHistory() {
  const mediaHistoryNode = document.getElementById("profile-media-history");
  if (!mediaHistoryNode) return;
  const posts = getProfilePosts();
  const mediaItems = posts.flatMap((post) => post.media || []);

  if (!mediaItems.length) {
    mediaHistoryNode.innerHTML = '<p class="auth-status">No photos shared yet.</p>';
    return;
  }

  mediaHistoryNode.innerHTML = mediaItems
    .map((item) => `<div class="profile-media-card"><img src="${item.src}" alt="Media" class="post-media" /></div>`)
    .join("");
}

function renderProfileFeed() {
  if (!adminFeed) return;
  const posts = getProfilePosts();
  if (!posts.length) {
    adminFeed.innerHTML = `<p class="auth-status">No profile posts yet. Share an update above.</p>`;
    return;
  }

  adminFeed.innerHTML = posts
    .slice()
    .reverse()
    .map((post) => {
      const mediaHtml = (post.media || []).map((item) => `<img src="${item.src}" alt="Media" class="post-media" />`).join("");
      const isEditing = editingPostId === post.id;

      return `
        <article class="post-card">
          <div class="post-header">
            <span class="post-author">${escapeHtml(post.author)}</span>
            <span class="post-time">${new Date(post.timestamp).toLocaleString()}</span>
          </div>
          ${isEditing
            ? `
              <textarea class="edit-post-input" data-post-id="${post.id}">${escapeHtml(post.text)}</textarea>
              <div class="admin-actions">
                <button type="button" class="btn primary save-post-btn" data-post-id="${post.id}">Save</button>
                <button type="button" class="btn secondary cancel-edit-btn">Cancel</button>
              </div>
            `
            : `
              <p class="post-text">${escapeHtml(post.text)}</p>
              <div class="admin-actions">
                <button type="button" class="btn secondary edit-post-btn" data-post-id="${post.id}">Edit</button>
                <button type="button" class="btn secondary delete-post-btn" data-post-id="${post.id}">Delete</button>
              </div>
            `}
          <div class="post-media-grid">${mediaHtml}</div>
        </article>
      `;
    })
    .join("");
}

function renderViewProfileSummary() {
  if (!viewProfileSummary) return;
  const person = getSelectedPhotographer();
  if (viewProfileTitle) {
    viewProfileTitle.textContent = person ? `${person.name}'s profile` : "Photographer profile";
  }
  if (!person) return;

  viewProfileSummary.innerHTML = `
    <div class="profile-summary-card">
      <div>
        <h3>${person.name}</h3>
        <p><strong>Location:</strong> ${person.location}</p>
        <p><strong>Device:</strong> ${person.device}</p>
        <p><strong>Packages:</strong> ${person.packages}</p>
        <p><strong>Contact:</strong> ${person.contact}</p>
      </div>
      <div class="profile-summary-actions">
        <div class="profile-summary-badge">${person.location}</div>
      </div>
    </div>
  `;
}

function renderViewProfileMediaHistory() {
  if (!viewProfileMediaHistory) return;
  const posts = getProfilePosts();
  const mediaItems = posts.flatMap((post) => post.media || []);
  if (!mediaItems.length) {
    viewProfileMediaHistory.innerHTML = '<p class="auth-status">No photos shared yet.</p>';
    return;
  }
  viewProfileMediaHistory.innerHTML = mediaItems
    .map((item) => `<div class="profile-media-card"><img src="${item.src}" alt="Media" class="post-media" /></div>`)
    .join("");
}

function renderViewProfileFeed() {
  if (!viewProfileFeed) return;
  const posts = getProfilePosts();
  if (!posts.length) {
    viewProfileFeed.innerHTML = '<p class="auth-status">No profile posts yet.</p>';
    return;
  }
  viewProfileFeed.innerHTML = posts
    .slice()
    .reverse()
    .map((post) => {
      const mediaHtml = (post.media || []).map((item) => `<img src="${item.src}" alt="Media" class="post-media" />`).join("");
      return `
        <article class="post-card">
          <div class="post-header">
            <span class="post-author">${escapeHtml(post.author)}</span>
            <span class="post-time">${new Date(post.timestamp).toLocaleString()}</span>
          </div>
          <p class="post-text">${escapeHtml(post.text)}</p>
          <div class="post-media-grid">${mediaHtml}</div>
        </article>
      `;
    })
    .join("");
}

function renderProfilePage() {
  renderProfileSummary();
  renderProfileMediaHistory();
  renderProfileFeed();
}

function renderViewProfilePage() {
  renderViewProfileSummary();
  renderViewProfileMediaHistory();
  renderViewProfileFeed();
}

async function saveProfileDetails() {
  const person = getSelectedPhotographer();
  if (!person) return;

  const nameInput = document.getElementById("profile-edit-name");
  const locationInput = document.getElementById("profile-edit-location");
  const deviceInput = document.getElementById("profile-edit-device");
  const packagesInput = document.getElementById("profile-edit-packages");
  const contactInput = document.getElementById("profile-edit-contact");

  const newName = nameInput ? nameInput.value.trim() : person.name;
  const newLocation = locationInput ? locationInput.value.trim() : person.location;
  const newDevice = deviceInput ? deviceInput.value.trim() : person.device;
  const newPackages = packagesInput ? packagesInput.value.trim() : person.packages;
  const newContact = contactInput ? contactInput.value.trim() : person.contact;

  if (!newName || !newLocation || !newContact) {
    showToast("Please fill in your name, location, and contact.", "error");
    return;
  }

  // Delete previous global entity record mapping before renaming
  await deletePhotographerFromCloud(person.name);

  person.name = newName;
  person.location = newLocation;
  person.device = newDevice;
  person.packages = newPackages;
  person.contact = newContact;
  person.summary = `A photographer from ${newLocation} offering ${newPackages} packages.`;

  await savePhotographerToCloud(person);
  editingProfileDetails = false;
  await initializeGlobalApplication();
}

async function deleteCurrentProfile() {
  const person = getSelectedPhotographer();
  if (!person) return;
  const confirmed = window.confirm(`Are you sure you want to delete ${person.name}'s profile?`);
  if (!confirmed) return;

  await deletePhotographerFromCloud(person.name);
  photographers.splice(currentPhotographerIndex, 1);
  currentPhotographerIndex = 0;
  await initializeGlobalApplication();
  showToast("Profile deleted globally.", "success");
}

async function readMediaFiles(files) {
  const entries = Array.from(files);
  const readers = entries.map(
    (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, type: file.type, src: reader.result });
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      })
  );
  const loaded = await Promise.all(readers);
  return loaded.filter(Boolean);
}

if (detailsForm) {
  detailsForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nameInput = document.getElementById("name");
    const locationInput = document.getElementById("location");
    const deviceInput = document.getElementById("device");
    const packagesInput = document.getElementById("packages");
    const contactInput = document.getElementById("details-contact");

    const name = nameInput ? nameInput.value.trim() : "";
    const location = locationInput ? locationInput.value.trim() : "";
    const device = deviceInput ? deviceInput.value.trim() : "";
    const packages = packagesInput ? packagesInput.value.trim() : "";
    const contact = contactInput ? contactInput.value.trim() : "";
    let avatar = "";

    if (photosInput && photosInput.files && photosInput.files.length) {
      avatar = await readFileAsDataUrl(photosInput.files[0]);
    }

    if (!name || !location || !contact) {
      if (detailsStatus) {
        detailsStatus.textContent = "Please fill in your name, location, and contact details.";
        detailsStatus.className = "auth-status error";
      }
      return;
    }

    const newPhotographer = {
      name, location, device, packages, contact,
      avatar: avatar || "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=320&q=80",
      summary: `A photographer from ${location} offering ${packages} packages.`,
      isOwner: true, ownerPhone: currentUser ? currentUser.phone : null
    };

    await savePhotographerToCloud(newPhotographer);
    await initializeGlobalApplication();

    lastSubmitter = newPhotographer;
    updateSubmitterPage(newPhotographer);
    switchScreen("submitter");
    detailsForm.reset();
  });
}

function renderPhotographers(query = "") {
  if (!photographerList) return;
  const normalized = query.trim().toLowerCase();
  const filtered = normalized ? photographers.filter((person) => person.name.toLowerCase().includes(normalized)) : photographers;

  if (!filtered.length) {
    photographerList.innerHTML = `<p class="auth-status">No photographers found.</p>`;
    return;
  }

  photographerList.innerHTML = filtered
    .map((person) => {
      const originalIndex = photographers.indexOf(person);
      const selected = currentPhotographerIndex === originalIndex;
      return `
        <article class="photographer-card ${selected ? "active" : ""}" data-index="${originalIndex}">
          <div class="photographer-avatar">
            <img src="${person.avatar}" alt="profile" />
          </div>
          <div class="photographer-card-content">
            <h3>${escapeHtml(person.name)}</h3>
            <p><strong>Location:</strong> ${escapeHtml(person.location)}</p>
            <div class="photographer-card-description ${selected ? "open" : ""}">
              <p>${escapeHtml(person.summary)}</p>
              <p><strong>Device:</strong> ${escapeHtml(person.device)}</p>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function showPhotographer(index) {
  const person = photographers[index];
  if (!person) return;
  currentPhotographerIndex = index;
  renderPhotographers();

  if (isCurrentUserProfile(person)) {
    switchScreen("admin");
    renderProfilePage();
  } else {
    switchScreen("view-profile");
    renderViewProfilePage();
  }
}

if (viewPhotographersButton) {
  viewPhotographersButton.addEventListener("click", () => {
    switchScreen("photographers");
  });
}

if (updateDetailsButton) {
  updateDetailsButton.addEventListener("click", () => {
    switchScreen("details");
  });
}

if (document.body) {
  document.body.addEventListener("click", async (event) => {
    const editProfileButton = event.target.closest("#edit-profile-btn");
    if (editProfileButton) { editingProfileDetails = true; renderProfileSummary(); return; }

    const saveProfileButton = event.target.closest("#save-profile-btn");
    if (saveProfileButton) { await saveProfileDetails(); return; }

    const cancelProfileButton = event.target.closest("#cancel-profile-edit-btn");
    if (cancelProfileButton) { editingProfileDetails = false; renderProfileSummary(); return; }

    const deleteProfileButton = event.target.closest("#delete-profile-btn");
    if (deleteProfileButton) { await deleteCurrentProfile(); }
  });
}

if (adminPostForm) {
  adminPostForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const person = getSelectedPhotographer();
    if (!person) return;

    const text = postTextInput ? postTextInput.value.trim() : "";
    const media = postMediaInput && postMediaInput.files ? await readMediaFiles(postMediaInput.files) : [];

    const newPost = {
      id: Date.now().toString(),
      author: person.name,
      timestamp: Date.now(),
      text,
      media
    };

    await savePostToCloud(newPost);
    if (postTextInput) postTextInput.value = "";
    if (postMediaInput) postMediaInput.value = "";
    await initializeGlobalApplication();
  });
}

if (photographerList) {
  photographerList.addEventListener("click", (event) => {
    const card = event.target.closest(".photographer-card");
    if (!card) return;
    showPhotographer(Number(card.getAttribute("data-index")));
  });
}

if (adminFeed) {
  adminFeed.addEventListener("click", async (event) => {
    const editButton = event.target.closest(".edit-post-btn");
    if (editButton) { editingPostId = editButton.dataset.postId; renderProfileFeed(); return; }

    const saveButton = event.target.closest(".save-post-btn");
    if (saveButton) {
      const postId = saveButton.dataset.postId;
      const textarea = adminFeed.querySelector(`.edit-post-input[data-post-id="${postId}"]`);
      const post = adminPosts.find((item) => item.id === postId);
      if (post && textarea) {
        post.text = textarea.value.trim();
        await savePostToCloud(post);
        editingPostId = null;
        await initializeGlobalApplication();
      }
      return;
    }

    const deleteButton = event.target.closest(".delete-post-btn");
    if (deleteButton) {
      const postId = deleteButton.dataset.postId;
      if (window.confirm("Delete this update?")) {
        await deletePostFromCloud(postId);
        await initializeGlobalApplication();
      }
    }
  });
}