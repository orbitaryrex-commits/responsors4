// ==========================================
// 1. STATE & INITIAL SEED DATA
// ==========================================
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const state = {
    user: null, // { name, email, initials }
    authMode: 'login', // 'login' (find existing) | 'signup' (create new)
    userCredentials: {}, // { [email]: { name, initials, passwordHash, updatedAt } }
    role: null, // 'youtuber' | 'company'
    youtuberUsername: '',
    companyUsername: '',
    currentView: 'home', // 'home' | 'role-select' | 'yt-username' | 'yt-wants' | 'co-username' | 'co-window' | 'co-create' | 'co-thanks' | 'marketplace' | 'my-listings' | 'legal'
    previousView: 'home',
    legalSection: 'terms', // 'terms' | 'privacy'
    marketplaceTab: 'offers', // 'offers' | 'wants'
    marketplaceCategory: '', // '' = all categories
    marketplaceSearch: '', // free-text search within the active tab
    revealedContacts: {}, // { id: true }
    pendingSubmission: null, // { kind: 'want'|'offer', item: Object, pricing: Object }
    totalRevenueCollected: 0,
    // Purchase log (kept even after a listing is removed or expires):
    // { id, kind: 'want'|'offer', plan: 'daily'|'weekly'|'monthly', days, amount, tier, buyerEmail, listingName, method, at }
    sales: [],
    // Anonymous running totals (no names/emails). Kept even when the detailed log is switched off.
    stats: { plans: { daily: { count: 0, amount: 0 }, weekly: { count: 0, amount: 0 }, monthly: { count: 0, amount: 0 } }, kinds: { want: 0, offer: 0 } },
    // Owner privacy switches
    settings: { storeLogs: true, storePayout: true },
    // Where the owner's money should land (owner-editable on the Revenue page)
    payout: { upi: '', paypal: '', bankHolder: '', bankAccount: '', bankIfsc: '', wallet: '' },
    offers: [
        {
            id: 'offer-1',
            ownerEmail: 'partnerships@novatech.io',
            availability: 'online', // 'online' | 'offline'
            companyUsername: 'NordShield_Team',
            category: 'Tech & Software',
            companyName: 'NordShield VPN',
            userWebsite: 'https://nordshield-security.com',
            budgetAmount: '$800 / integration',
            product: 'Next-gen encrypted VPN & Password Vault for gamers and remote workers. 60-second mid-roll integration with custom promo code.',
            subscribersRequired: '50K+ Subscribers',
            videoType: 'Long Video',
            businessEmail: 'sponsors@nordshield-security.com',
            days: 14,
            pricePaid: 65,
            createdAt: Date.now() - (1 * MS_PER_DAY),
            expiresAt: Date.now() + (13 * MS_PER_DAY)
        },
        {
            id: 'offer-2',
            ownerEmail: 'partnerships@novatech.io',
            availability: 'online',
            companyUsername: 'PixelForgeAI',
            category: 'Tech & Software',
            companyName: 'PixelForge Studio',
            userWebsite: 'https://pixelforge.ai',
            budgetAmount: '$300 / Short',
            product: 'AI thumbnail & video clip generator built specifically for YouTube creators. Show a quick 30-second before/after demo!',
            subscribersRequired: '10K+ Subscribers',
            videoType: 'Short',
            businessEmail: 'creators@pixelforge.ai',
            days: 7,
            pricePaid: 35,
            createdAt: Date.now() - (0.5 * MS_PER_DAY),
            expiresAt: Date.now() + (6.5 * MS_PER_DAY)
        },
        {
            id: 'offer-3',
            ownerEmail: 'partnerships@novatech.io',
            availability: 'online',
            companyUsername: 'AeroBrew_Official',
            category: 'Food & Drink',
            companyName: 'AeroBrew Cold Coffee',
            userWebsite: 'https://aerobrewdrink.com',
            budgetAmount: '$1,500 / campaign',
            product: 'Zero-sugar functional cold brew cans infused with L-theanine for late-night editing sessions. Product placement + pinned link.',
            subscribersRequired: '100K+ Subscribers',
            videoType: 'Both (Short & Long)',
            businessEmail: 'collabs@aerobrewdrink.com',
            days: 30,
            pricePaid: 120,
            createdAt: Date.now() - (2 * MS_PER_DAY),
            expiresAt: Date.now() + (28 * MS_PER_DAY)
        }
    ],
    wants: [
        {
            id: 'want-1',
            ownerEmail: 'alex.creator@gmail.com',
            availability: 'online', // 'online' | 'offline'
            youtuberUsername: 'TechWithKai',
            category: 'Tech & Software',
            moneyWanted: '$1,200',
            channelUrl: 'https://youtube.com/@TechWithKai',
            userWebsite: 'https://creatorhub.io/kai',
            contactEmail: 'kai.business@creatorhub.io',
            negotiable: 'Negotiable',
            days: 7,
            pricePaid: 25,
            createdAt: Date.now() - (1 * MS_PER_DAY),
            expiresAt: Date.now() + (6 * MS_PER_DAY)
        },
        {
            id: 'want-2',
            ownerEmail: 'alex.creator@gmail.com',
            availability: 'online',
            youtuberUsername: 'VeloceGaming',
            category: 'Gaming',
            moneyWanted: '$450',
            channelUrl: 'https://youtube.com/@VeloceGaming',
            userWebsite: '',
            contactEmail: 'deals@velocegaming.gg',
            negotiable: 'Fixed Price',
            days: 3,
            pricePaid: 15,
            createdAt: Date.now() - (0.4 * MS_PER_DAY),
            expiresAt: Date.now() + (2.6 * MS_PER_DAY)
        },
        {
            id: 'want-3',
            ownerEmail: 'alex.creator@gmail.com',
            availability: 'online',
            youtuberUsername: 'MinimalistMaya',
            category: 'Lifestyle',
            moneyWanted: '$2,500',
            channelUrl: 'https://youtube.com/@MinimalistMaya',
            userWebsite: 'https://mayastudio.co',
            contactEmail: 'maya@mayastudio.co',
            negotiable: 'Negotiable',
            days: 30,
            pricePaid: 90,
            createdAt: Date.now() - (3 * MS_PER_DAY),
            expiresAt: Date.now() + (27 * MS_PER_DAY)
        }
    ]
};

// ==========================================
// 1.5 LOCAL PERSISTENCE (single browser only, demo until a backend exists)
// ==========================================
const STORAGE_KEY = 'responsors_state_v1';
const PERSISTED_KEYS = ['user', 'role', 'userCredentials', 'youtuberUsername', 'companyUsername',
    'revealedContacts', 'totalRevenueCollected', 'sales', 'stats', 'settings', 'payout', 'offers', 'wants'];

function defaultPayout() {
    return { upi: '', paypal: '', bankHolder: '', bankAccount: '', bankIfsc: '', wallet: '' };
}
function defaultStats() {
    return { plans: { daily: { count: 0, amount: 0 }, weekly: { count: 0, amount: 0 }, monthly: { count: 0, amount: 0 } }, kinds: { want: 0, offer: 0 } };
}

function syncProfile() {
    // Remember each account's role, handles and unlocked contacts so signing back in restores them
    if (!state.user) return;
    const cred = state.userCredentials[state.user.email.toLowerCase()];
    if (!cred) return;
    cred.profile = {
        role: state.role,
        youtuberUsername: state.youtuberUsername,
        companyUsername: state.companyUsername,
        revealedContacts: state.revealedContacts
    };
}

function restoreProfile(email, cred) {
    // Bring back what this account had before; fall back to its existing listings for older accounts
    const p = cred.profile || {};
    const mine = (list) => (list || []).filter(i => (i.ownerEmail || '').toLowerCase() === email);
    const myWant = mine(state.wants)[0], myOffer = mine(state.offers)[0];
    state.youtuberUsername = p.youtuberUsername || (myWant ? myWant.youtuberUsername : '') || '';
    state.companyUsername = p.companyUsername || (myOffer ? myOffer.companyUsername : '') || '';
    state.role = p.role || (myOffer && !myWant ? 'company' : myWant && !myOffer ? 'youtuber' : null);
    state.revealedContacts = p.revealedContacts || {};
}

function saveState() {
    if (window.__wiping) return;
    syncProfile();
    try {
        const snapshot = {};
        PERSISTED_KEYS.forEach(k => { snapshot[k] = state[k]; });
        if (!state.settings.storeLogs) snapshot.sales = [];                 // detailed payment log not written to disk
        if (!state.settings.storePayout) snapshot.payout = defaultPayout(); // payout details not written to disk
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (e) { /* storage unavailable (private mode / sandbox) */ }
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        PERSISTED_KEYS.forEach(k => { if (saved[k] !== undefined) state[k] = saved[k]; });
        if (!Array.isArray(state.sales)) state.sales = [];
        state.payout = Object.assign(defaultPayout(), state.payout || {});
        state.settings = Object.assign({ storeLogs: true, storePayout: true }, state.settings || {});
        if (!saved.stats) {
            // Older save: build the running totals from the existing payment log once
            state.stats = defaultStats();
            state.sales.forEach(x => {
                if (!state.stats.plans[x.plan]) return;
                state.stats.plans[x.plan].count++; state.stats.plans[x.plan].amount += x.amount || 0;
                if (state.stats.kinds[x.kind] !== undefined) state.stats.kinds[x.kind]++;
            });
        }
        // Drop expired listings so storage doesn't grow forever
        state.wants = getActiveItems(state.wants || []);
        state.offers = getActiveItems(state.offers || []);
    } catch (e) { /* corrupt or unavailable storage: keep seed data */ }
}

// ==========================================
// 1.6 OWNER ACCESS
// ==========================================
// Accounts with full owner/admin rights (revenue, all listings, accounts, takedowns).
// NOTE: client-side only until a backend verifies email ownership.
const OWNER_EMAILS = ['orbitaryrex@gmail.com'];

function isOwner() {
    return !!(state.user && OWNER_EMAILS.includes(state.user.email.toLowerCase()));
}

// ==========================================
// 2. PRICING & EXPIRATION HELPERS
// ==========================================
function calculatePricing(days, type = 'company') {
    // Calculate total listing cost using monthly, weekly, and daily bundle tiers
    const validDays = Math.max(1, Math.min(365, parseInt(days) || 1));
    const dailyRate = type === 'company' ? 6 : 5;
    const weeklyRate = type === 'company' ? 35 : 25;
    const monthlyRate = type === 'company' ? 120 : 90;

    // Cost of a remainder shorter than a month, capped so it never exceeds the next bundle up
    const subMonthCost = (d) => {
        const weeks = Math.floor(d / 7);
        const rem = d % 7;
        const remCost = Math.min(rem * dailyRate, rem > 0 ? weeklyRate : 0);
        return Math.min((weeks * weeklyRate) + remCost, d > 0 ? monthlyRate : 0);
    };

    const months = Math.floor(validDays / 30);
    let total = (months * monthlyRate) + subMonthCost(validDays % 30);
    const fullDailyCost = validDays * dailyRate;
    const savingsPct = Math.round((1 - total / fullDailyCost) * 100);

    let appliedTier;
    if (validDays >= 30) {
        appliedTier = `Monthly Bundle Applied (Save ${savingsPct}%)`;
    } else if (validDays >= 7 || total < fullDailyCost) {
        appliedTier = `Weekly Bundle Applied (Save ${savingsPct}%)`;
    } else {
        appliedTier = 'Standard Daily Rate';
    }

    if (isOwner()) {
        return {
            days: validDays, dailyRate, weeklyRate, monthlyRate,
            total: 0,
            appliedTier: 'Owner Account: Free'
        };
    }

    return {
        days: validDays,
        dailyRate,
        weeklyRate,
        monthlyRate,
        total,
        appliedTier
    };
}


// ==========================================
// 2.5 CATEGORY HELPERS
// ==========================================
const CATEGORY_SUGGESTIONS = ['Gaming', 'Tech & Software', 'Education', 'Beauty & Fashion', 'Food & Drink',
    'Fitness & Health', 'Finance', 'Travel', 'Lifestyle', 'Entertainment', 'Music', 'Business'];

function normalizeCategory(raw) {
    // Trim, collapse whitespace and cap length so categories stay tidy chips
    return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 30);
}



function listingMatchesSearch(item, isOffer, query) {
    // Every word typed must appear somewhere in the listing's public fields.
    // Contact emails are deliberately NOT searched so they can't be probed before unlocking.
    const fields = isOffer
        ? [item.companyName, item.companyUsername, item.product, item.category, item.videoType, item.subscribersRequired, item.budgetAmount]
        : [item.youtuberUsername, item.category, item.moneyWanted, item.negotiable];
    const haystack = fields.map(f => String(f || '')).join(' ').toLowerCase();
    return query.toLowerCase().split(/\s+/).filter(Boolean).every(term => haystack.includes(term));
}

function getMarketplaceItems() {
    // Items of the active tab after applying the category filter and the search box
    const isOffersTab = state.marketplaceTab === 'offers';
    const all = getActiveItems(isOffersTab ? state.offers : state.wants);
    const cat = state.marketplaceCategory.toLowerCase();
    const q = state.marketplaceSearch.trim();
    const shown = all.filter(i =>
        (!cat || normalizeCategory(i.category).toLowerCase() === cat) &&
        (!q || listingMatchesSearch(i, isOffersTab, q)));
    return { isOffersTab, all, shown };
}


function onMarketplaceSearch(value) {
    state.marketplaceSearch = String(value || '').slice(0, 80);
    const box = document.getElementById('marketplace-results');
    if (box) box.innerHTML = renderMarketplaceResults();
    const clear = document.getElementById('marketplace-search-clear');
    if (clear) clear.classList.toggle('hidden', !state.marketplaceSearch);
}

function clearMarketplaceSearch() {
    state.marketplaceSearch = '';
    render();
    const input = document.getElementById('marketplace-search');
    if (input) input.focus();
}

function setMarketplaceCategory(value) {
    state.marketplaceCategory = normalizeCategory(value);
    render();
}

// ==========================================
// 3. CORE UTILITIES
// ==========================================

function navigateTo(view, tab = null) {
    // Switch active application view and re-render the workspace
    if (state.currentView !== 'legal' && view === 'legal') {
        state.previousView = state.currentView;
    }
    state.currentView = view;
    if (tab) {
        if (tab !== state.marketplaceTab) { state.marketplaceCategory = ''; state.marketplaceSearch = ''; }
        state.marketplaceTab = tab;
    }
    updateNavbar();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openLegalPage(section = 'terms') {
    // Open the legal view and scroll to either Terms or Privacy Policy
    state.legalSection = section === 'privacy' ? 'privacy' : 'terms';
    navigateTo('legal');
    setTimeout(() => {
        const target = document.getElementById(`legal-${state.legalSection}`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 60);
}

function getActiveItems(items) {
    // Filter out listings whose expiration timestamp has passed
    const now = Date.now();
    return items.filter(item => item.expiresAt > now);
}

function formatRemainingDays(expiresAt) {
    // Format remaining duration before listing expiration
    const remainingMs = Math.max(0, expiresAt - Date.now());
    const remainingDays = Math.ceil(remainingMs / MS_PER_DAY);
    if (remainingDays <= 0) return 'Expiring soon';
    if (remainingDays === 1) return '1 day left';
    return `${remainingDays} days left`;
}

function setUserListingAvailability(kind, itemId, mode) {
    // Toggle a listing between online (available) and offline (not available)
    const normalizedMode = mode === 'offline' ? 'offline' : 'online';
    const list = kind === 'want' ? state.wants : state.offers;
    const target = list.find(entry => entry.id === itemId);
    if (!target) {
        showToast('Listing not found.', 'error');
        return;
    }
    target.availability = normalizedMode;
    showToast(
        normalizedMode === 'online'
            ? 'Listing is online and marked available.'
            : 'Listing is offline and marked not available.',
        normalizedMode === 'online' ? 'success' : 'info'
    );
    render();
}

function getMyListings() {
    // Retrieve active listings belonging to the currently signed-in user
    const activeWants = getActiveItems(state.wants);
    const activeOffers = getActiveItems(state.offers);

    if (!state.user || !state.user.email) {
        return { wants: [], offers: [] };
    }

    const currentEmail = state.user.email.toLowerCase();
    const myWants = activeWants.filter(w => {
        if (w.ownerEmail) return w.ownerEmail.toLowerCase() === currentEmail;
        return state.youtuberUsername && w.youtuberUsername.toLowerCase() === state.youtuberUsername.toLowerCase();
    });
    const myOffers = activeOffers.filter(o => {
        if (o.ownerEmail) return o.ownerEmail.toLowerCase() === currentEmail;
        return state.companyUsername && o.companyUsername.toLowerCase() === state.companyUsername.toLowerCase();
    });

    return { wants: myWants, offers: myOffers };
}

function copyListingContact(itemId) {
    // Look up the contact email by listing id (never interpolate user text into inline JS)
    const want = state.wants.find(w => w.id === itemId);
    if (want) return copyTextToClipboard(want.contactEmail, 'Creator Email');
    const offer = state.offers.find(o => o.id === itemId);
    if (offer) return copyTextToClipboard(offer.businessEmail, 'Business Email');
    showToast('Listing not found.', 'error');
}

function copyTextToClipboard(text, label = 'Text') {
    // Prefer the async Clipboard API, fall back to execCommand inside sandboxed frames
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text)
            .then(() => showToast(`${label} copied to clipboard!`, 'success'))
            .catch(() => legacyCopy(text, label));
        return;
    }
    legacyCopy(text, label);
}

function legacyCopy(text, label) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        showToast(`${label} copied to clipboard!`, 'success');
    } catch (err) {
        showToast(`Could not copy ${label}.`, 'error');
    }
    document.body.removeChild(textarea);
}

function sanitizeWebsiteUrl(rawUrl) {
    // Ensure optional external URLs include a valid http/https scheme
    if (!rawUrl) return '';
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
}

function safeHref(rawUrl) {
    // Only allow http(s) links in rendered hrefs (blocks javascript:, data:, etc.)
    try {
        const u = new URL(rawUrl);
        return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '#';
    } catch (e) {
        return '#';
    }
}

function isValidYoutubeUrl(rawUrl) {
    // Require an http(s) URL on a YouTube domain for creator channel links
    try {
        const u = new URL(rawUrl);
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
        return /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(u.hostname);
    } catch (e) {
        return false;
    }
}

function revealContact(itemId) {
    // Unlock contact email display for a selected listing (online listings only)
    const item = state.wants.find(w => w.id === itemId) || state.offers.find(o => o.id === itemId);
    if (!item || item.availability === 'offline') {
        showToast('This listing is offline right now.', 'info');
        return;
    }
    state.revealedContacts[itemId] = true;
    showToast('Contact email unlocked! You can now copy it to reach out.', 'success');
    render();
}

function escapeHtml(str) {
    // Escape user-provided strings before injecting into HTML templates
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}


// ==========================================
// 4. PASSWORD & GOOGLE AUTH HANDLERS
// ==========================================
function hashPasswordClient(password) {
    // Compute a deterministic FNV-1a hash for client-side credential matching
    let hash = 2166136261;
    for (let i = 0; i < password.length; i++) {
        hash ^= password.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
}





function openGoogleModal(defaultMode = null) {
    // Display the authentication modal
    const modal = document.getElementById('google-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setAuthMode(defaultMode || state.authMode || 'login');
    updatePasswordStrengthMeter();
}

function closeGoogleModal() {
    // Hide the authentication modal
    const modal = document.getElementById('google-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    const passEl = document.getElementById('auth-password-input');
    if (passEl) { passEl.value = ''; passEl.type = 'password'; }
    updatePasswordStrengthMeter();
}

function completeGoogleLogin(name, email, initials, password = '', mode = null) {
    // Authenticate an existing account or register a new account
    const normalizedEmail = email.trim().toLowerCase();
    const pwHash = hashPasswordClient(password);
    const existingCred = state.userCredentials[normalizedEmail];
    const activeMode = mode || state.authMode || 'login';

    if (activeMode === 'login') {
        if (!existingCred) {
            showToast('No existing account found for this email. Choose "Create account" to make one.', 'error');
            return;
        }
        if (existingCred.passwordHash !== pwHash) {
            showToast('Incorrect password for this existing account. Please try again.', 'error');
            return;
        }
        const resolvedName = existingCred.name || name;
        const resolvedInitials = existingCred.initials || initials;
        state.user = {
            name: resolvedName,
            email: normalizedEmail,
            initials: resolvedInitials
        };
        closeGoogleModal();
        updateNavbar();
        restoreProfile(normalizedEmail, existingCred);
        showToast(`Welcome back! Logged into existing account ${resolvedName}.`, 'success');
        // Resume where they left off instead of making them set everything up again
        if (state.role === 'youtuber' && state.youtuberUsername) navigateTo('yt-wants');
        else if (state.role === 'company' && state.companyUsername) navigateTo('co-window');
        else navigateTo('role-select');
        return;
    }

    if (existingCred) {
        showToast('An account with this email already exists. Choose "Log in" to access it.', 'error');
        return;
    }

    state.userCredentials[normalizedEmail] = {
        name,
        initials,
        passwordHash: pwHash,
        updatedAt: Date.now()
    };

    state.user = {
        name,
        email: normalizedEmail,
        initials
    };
    closeGoogleModal();
    updateNavbar();
    showToast(`New account created! Welcome to Responsors, ${name}!`, 'success');
    navigateTo('role-select');
}

function handleCustomGoogleSubmit(e) {
    // Validate form inputs and legal consent checkbox before completing auth
    e.preventDefault();
    const emailInput = document.getElementById('custom-google-email');
    const passInput = document.getElementById('auth-password-input');
    const legalCheckbox = document.getElementById('signup-legal-checkbox');
    const email = emailInput.value.trim();
    const password = passInput ? passInput.value : '';

    if (!email) return;
    if (!password || password.length < 6) {
        showToast('Please enter a password of at least 6 characters.', 'error');
        return;
    }
    if (state.authMode === 'signup' && legalCheckbox && !legalCheckbox.checked) {
        showToast('Please agree to the Terms & Disclaimer and Privacy Policy first.', 'error');
        return;
    }

    const rawName = email.split('@')[0].replace(/[._-]/g, ' ');
    const formattedName = rawName.replace(/\b\w/g, l => l.toUpperCase());
    const initials = formattedName.slice(0, 2).toUpperCase();
    completeGoogleLogin(formattedName, email, initials, password, state.authMode);
}

function logoutUser() {
    // Clear session state and return to home view (profile is saved first so login restores it)
    syncProfile();
    state.user = null;
    state.role = null;
    state.youtuberUsername = '';
    state.companyUsername = '';
    state.revealedContacts = {};
    state.pendingSubmission = null;
    const emailEl = document.getElementById('custom-google-email');
    const passEl = document.getElementById('auth-password-input');
    if (emailEl) emailEl.value = '';
    if (passEl) { passEl.value = ''; passEl.type = 'password'; }
    saveState();
    showToast('Signed out of Responsors', 'info');
    navigateTo('home');
}

// ==========================================
// 5. VIEW RENDERERS
// ==========================================
function userRemoveListing(kind, itemId) {
    // Let a signed-in user permanently delete one of their own listings
    const key = kind === 'want' ? 'wants' : 'offers';
    const item = state[key].find(i => i.id === itemId);
    if (!item || !state.user || (item.ownerEmail || '').toLowerCase() !== state.user.email.toLowerCase()) {
        showToast('You can only remove your own listings.', 'error');
        return;
    }
    if (!confirm('Delete this listing? This cannot be undone and the fee is not refunded.')) return;
    state[key] = state[key].filter(i => i.id !== itemId);
    showToast('Listing deleted.', 'success');
    render();
}



function render() {
    // Render the active view inside #app-root with error handling
    const root = document.getElementById('app-root');
    if (!root) return;

    try {
        switch (state.currentView) {
            case 'home':
                root.innerHTML = renderHomeView();
                break;
            case 'role-select':
                root.innerHTML = renderRoleSelectView();
                break;
            case 'yt-username':
                root.innerHTML = renderYoutuberUsernameView();
                break;
            case 'yt-wants':
                root.innerHTML = renderYoutuberWantsView();
                updateYoutuberPricePreview();
                break;
            case 'co-username':
                root.innerHTML = renderCompanyUsernameView();
                break;
            case 'co-window':
                root.innerHTML = renderCompanyCreatorWindowView();
                break;
            case 'co-create':
                root.innerHTML = renderCompanyCreateOfferView();
                updateCompanyPricePreview();
                break;
            case 'co-thanks':
                root.innerHTML = renderCompanyThankYouView();
                break;
            case 'marketplace':
                root.innerHTML = renderMarketplaceView();
                break;
            case 'my-listings':
                root.innerHTML = renderMyListingsView();
                break;
            case 'owner':
                root.innerHTML = isOwner() ? renderOwnerView() : renderHomeView();
                break;
            case 'revenue':
                root.innerHTML = isOwner() ? renderRevenueView() : renderHomeView();
                break;
            case 'legal':
                root.innerHTML = renderLegalView();
                break;
            default:
                root.innerHTML = renderHomeView();
        }
        highlightNav();
        saveState();
    } catch (err) {
        root.innerHTML = `<div class="card empty narrow"><h2>This page could not be shown</h2><p>${escapeHtml(err.message || 'Unexpected display error')}</p>
            <button type="button" class="btn btn-primary" onclick="navigateTo('home')">Go to home</button></div>`;
    }
}

function renderLegalView() {
    // Render combined Terms of Service & Liability Disclaimer and Privacy Policy
    const backTarget = state.previousView && state.previousView !== 'legal' ? state.previousView : 'home';
    const isTerms = state.legalSection !== 'privacy';

    return `
        <div class="medium legal">
            <button type="button" class="back" onclick="navigateTo('${backTarget}')">Back</button>
            <div class="seg" style="margin-bottom:20px">
                <button type="button" aria-pressed="${isTerms}" onclick="openLegalPage('terms')">Terms and disclaimer</button>
                <button type="button" aria-pressed="${!isTerms}" onclick="openLegalPage('privacy')">Privacy policy</button>
            </div>

            <!-- TERMS OF SERVICE & LIABILITY DISCLAIMER -->
            <section id="legal-terms" class="card">
                <h1>
                    Terms of Service &amp; Liability Disclaimer
                </h1>
                <p>Effective Date: November 28, 2026. Last updated: November 28, 2026</p>

                <p>
                    By accessing, registering an account on, or using <strong>Responsors</strong> (the "Platform"), you agree to be bound by these Terms of Service. If you do not agree to all terms and disclaimers below, do not use the Platform.
                </p>

                <div>
                    <div class="clause">
                        <h2>1. Marketplace Role Only (No Party to Agreements)</h2>
                        <p class="mb-2">
                            Responsors operates strictly as an online listing and discovery directory connecting content creators and sponsoring companies. <strong>We are not an agency, broker, employer, escrow service, or party to any agreement</strong> made between users.
                        </p>
                        <ul>
                            <li>All sponsorship negotiations, contracts, video deliverables, deadlines, and payments occur solely between the creator and the sponsor at their own risk.</li>
                            <li>We do not verify, endorse, or guarantee the identity, financial solvency, channel metrics, or trustworthiness of any user or company listed on the Platform.</li>
                        </ul>
                    </div>

                    <div class="clause">
                        <h2>2. "As-Is" and "As-Available" Service</h2>
                        <p>
                            The Platform is provided on an <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong> basis without warranties of any kind. We do not guarantee uninterrupted uptime, bug-free operation, sponsorship deals, revenue outcomes, or the accuracy of user-submitted listings, pricing tiers, or Online/Offline availability statuses.
                        </p>
                    </div>

                    <div class="clause">
                        <h2>3. Limitation of Liability</h2>
                        <p class="mb-2">
                            To the maximum extent permitted by applicable law, <strong>Responsors, its owner, developers, and affiliates shall not be liable</strong> for any direct, indirect, incidental, consequential, or financial damages resulting from:
                        </p>
                        <ul>
                            <li>Failed sponsorships, unpaid invoices, chargebacks, or breach of contract between creators and sponsors.</li>
                            <li>Fraud, misrepresentation, impersonation, or misconduct by any user on or off the Platform.</li>
                            <li>Unauthorized access to your account caused by weak passwords, phishing, or compromised user devices.</li>
                            <li>Data loss, server outages, bugs, or third-party hosting and database provider failures.</li>
                        </ul>
                    </div>

                    <div class="clause">
                        <h2>4. User Responsibility &amp; Indemnification</h2>
                        <p>
                            You are solely responsible for securing your account credentials, ensuring the accuracy of your listings, and conducting due diligence before entering into any financial or sponsorship deal. You agree to <strong>indemnify and hold harmless</strong> Responsors and its owner from any claims, disputes, losses, or legal expenses arising out of your use of the Platform or agreements with other users.
                        </p>
                    </div>

                    <div class="clause">
                        <h2>5. Account Termination &amp; Governing Law</h2>
                        <p>
                            We reserve the right to suspend, edit, or remove any account or listing at any time, without prior notice or liability, if we suspect spam, fraud, abuse, or violation of these Terms. These Terms are governed by the laws of <strong>India</strong>, and any disputes shall be subject to the exclusive jurisdiction of the courts in <strong>New Delhi, India</strong>.
                        </p>
                    </div>
                </div>
            </section>

            <!-- PRIVACY POLICY -->
            <section id="legal-privacy" class="card">
                <h1>
                    Privacy Policy
                </h1>
                <p>Effective Date: November 28, 2026. Last updated: November 28, 2026</p>

                <p>
                    Responsors ("we," "our," or "us") respects your privacy. This Privacy Policy explains what personal data we collect, why we collect it, how we store it, and your rights under applicable laws (including India's Digital Personal Data Protection Act and GDPR).
                </p>

                <div>
                    <div class="clause">
                        <h2>1. Information We Collect</h2>
                        <ul>
                            <li><strong>Account &amp; Authentication Data:</strong> Email address, username/handle, selected role (Creator or Sponsor), and cryptographically hashed passwords.</li>
                            <li><strong>Marketplace &amp; Listing Data:</strong> Public profile details, YouTube channel URLs, company websites, sponsorship rates/budgets, listing durations, and Online/Offline availability statuses.</li>
                            <li><strong>Technical &amp; Session Data:</strong> Basic server logs, IP addresses, browser type, and essential session storage required to operate and protect the Platform.</li>
                        </ul>
                    </div>

                    <div class="clause">
                        <h2>2. How &amp; Why We Use Information</h2>
                        <p>
                            We process your information strictly to create and secure accounts, display creator and sponsor listings on the marketplace, enable contact discovery between creators and brands, and prevent spam or abuse. We do <strong>not</strong> sell, rent, or trade your personal data to third parties or data brokers.
                        </p>
                    </div>

                    <div class="clause">
                        <h2>3. Data Storage &amp; No Absolute Security Guarantee</h2>
                        <p>
                            Your data is stored using trusted third-party infrastructure providers solely to run the Service. While we implement standard technical safeguards (such as HTTPS encryption and password hashing), <strong>no internet platform or transmission is 100% secure</strong>. You share information and use the Platform at your own risk, and Responsors is not responsible for breaches or outages caused by third-party providers or events beyond our reasonable control.
                        </p>
                    </div>

                    <div class="clause">
                        <h2>4. Your Privacy Rights &amp; Age Requirement</h2>
                        <p>
                            Responsors is intended for users aged <strong>18 and older</strong>. You have the right to request access to, correction of, or erasure of your personal data, or to withdraw consent by deleting your account or contacting us.
                        </p>
                    </div>

                    <div class="clause">
                        <h2>5. Contact &amp; Grievance Officer</h2>
                        <p>
                            For privacy inquiries, data deletion requests, or legal notices, contact our Grievance Officer:
                        </p>
                        <div>
                            <div><strong>Contact:</strong> Responsors Admin (Grievance Officer)</div>
                            <div><strong>Email:</strong> <span>support@responsors.app</span></div>
                            <div><strong>Location:</strong> New Delhi, India (Requests resolved within 30 days)</div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    `;
}



function isUsernameTaken(username, kind) {
    // A handle is taken if another account already has a listing under it
    const list = kind === 'want' ? state.wants : state.offers;
    const field = kind === 'want' ? 'youtuberUsername' : 'companyUsername';
    const me = state.user ? state.user.email.toLowerCase() : '';
    return list.some(item => (item[field] || '').toLowerCase() === username.toLowerCase()
        && (item.ownerEmail || '').toLowerCase() !== me);
}

// ==========================================
// OWNER PANEL
// ==========================================
function ownerRemoveListing(kind, itemId) {
    // Owner-only takedown of any listing (Terms §5: right to remove listings)
    if (!isOwner()) { showToast('Owner access required.', 'error'); return; }
    if (!confirm('Remove this listing permanently? This cannot be undone.')) return;
    const key = kind === 'want' ? 'wants' : 'offers';
    const before = state[key].length;
    state[key] = state[key].filter(item => item.id !== itemId);
    delete state.revealedContacts[itemId];
    showToast(state[key].length < before ? 'Listing removed.' : 'Listing not found.', state[key].length < before ? 'success' : 'error');
    render();
}

function ownerToggleListing(kind, itemId) {
    if (!isOwner()) { showToast('Owner access required.', 'error'); return; }
    const list = kind === 'want' ? state.wants : state.offers;
    const item = list.find(i => i.id === itemId);
    if (!item) return;
    setUserListingAvailability(kind, itemId, item.availability === 'offline' ? 'online' : 'offline');
}




// ==========================================
// REVENUE & PAYOUT PAGE (owner only)
// ==========================================
const PAYOUT_FIELDS = [
    { key: 'upi', label: 'UPI ID', placeholder: 'yourname@okaxis' },
    { key: 'paypal', label: 'PayPal / payment email', placeholder: 'you@example.com' },
    { key: 'bankHolder', label: 'Bank account holder name', placeholder: 'Name on the account' },
    { key: 'bankAccount', label: 'Bank account number', placeholder: 'Account number' },
    { key: 'bankIfsc', label: 'IFSC / SWIFT code', placeholder: 'e.g. HDFC0001234' },
    { key: 'wallet', label: 'Crypto wallet address (optional)', placeholder: 'Wallet address' }
];

function savePayoutAddress(e) {
    e.preventDefault();
    if (!isOwner()) { showToast('Owner access required.', 'error'); return; }
    const next = {};
    PAYOUT_FIELDS.forEach(f => {
        const el = document.getElementById('payout-' + f.key);
        next[f.key] = el ? el.value.trim().slice(0, 120) : '';
    });
    if (next.upi && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(next.upi)) {
        showToast('That UPI ID doesn\'t look right (example: name@okaxis).', 'error'); return;
    }
    if (next.paypal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.paypal)) {
        showToast('That payment email doesn\'t look right.', 'error'); return;
    }
    if (next.bankAccount && !/^[0-9A-Za-z\- ]{6,34}$/.test(next.bankAccount)) {
        showToast('Bank account number should be 6-34 letters/digits.', 'error'); return;
    }
    state.payout = next;
    showToast('Payout address saved.', 'success');
    render();
}

function clearPayoutAddress() {
    if (!isOwner()) return;
    if (!confirm('Clear all saved payout details?')) return;
    state.payout = defaultPayout();
    showToast('Payout details cleared.', 'info');
    render();
}

function copyPayoutField(key) {
    const v = state.payout && state.payout[key];
    if (v) copyTextToClipboard(v, 'Payout detail');
}

function toggleOwnerSetting(key) {
    if (!isOwner()) return;
    state.settings[key] = !state.settings[key];
    if (key === 'storeLogs' && !state.settings.storeLogs) state.sales = [];
    showToast(key === 'storeLogs'
        ? (state.settings.storeLogs ? 'Payment log will be stored.' : 'Payment log is off and the existing log was erased.')
        : (state.settings.storePayout ? 'Payout details will be saved on this device.' : 'Payout details are no longer saved to this device (they last until you close the tab).'), 'info');
    render();
}

function resetPaymentLog() {
    if (!isOwner()) return;
    if (!confirm('Erase the payment log (buyer emails, listings, dates)? Revenue and plan totals stay.')) return;
    state.sales = [];
    showToast('Payment log erased.', 'success');
    render();
}

function resetRevenue() {
    if (!isOwner()) return;
    if (!confirm('Reset ALL revenue: totals, plan counts and the payment log to zero? This cannot be undone.')) return;
    state.sales = [];
    state.totalRevenueCollected = 0;
    state.stats = defaultStats();
    showToast('Revenue reset to zero.', 'success');
    render();
}

function wipeAllSiteData() {
    if (!isOwner()) return;
    if (!confirm('Wipe EVERYTHING saved by this site in this browser (accounts, listings, revenue, payout details) and sign out?')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    window.__wiping = true; // stops the page from re-saving on the way out
    window.location.reload();
}

function maskMiddle(v) {
    // Show only the last 4 characters of an account number on screen
    const t = String(v || '');
    return t.length <= 4 ? t : '\u2022'.repeat(Math.min(t.length - 4, 10)) + t.slice(-4);
}


function selectRole(role) {
    // Set active role and navigate to the matching onboarding step
    state.role = role;
    if (role === 'youtuber') {
        navigateTo(state.youtuberUsername ? 'yt-wants' : 'yt-username');
    } else {
        navigateTo(state.companyUsername ? 'co-window' : 'co-username');
    }
}

// ==========================================
// 6. FLOW A: YOUTUBER ("LOOKING FOR OFFERS")
// ==========================================

function submitYoutuberUsername(e) {
    // Save creator username and advance to wants form
    e.preventDefault();
    const val = document.getElementById('yt-username-input').value.trim().replace(/^@+/, '');
    if (!val) return;
    if (isUsernameTaken(val, 'want')) {
        showToast(`@${val} is already taken by another creator. Try a different handle.`, 'error');
        return;
    }
    state.youtuberUsername = val;
    updateNavbar();
    navigateTo('yt-wants');
}


function setInputDays(inputId, days, mode) {
    // Set quick preset day duration and refresh pricing preview
    const el = document.getElementById(inputId);
    if (el) {
        el.value = days;
        if (mode === 'yt') updateYoutuberPricePreview();
        else updateCompanyPricePreview();
    }
}


function publishYoutuberWants(e) {
    // Build creator want listing object and open payment modal
    e.preventDefault();
    const rawMoney = document.getElementById('yt-money').value.trim();
    const formattedMoney = rawMoney.startsWith('$') ? rawMoney : `$${rawMoney}`;
    const channelUrl = document.getElementById('yt-url').value.trim();
    const userWebsite = sanitizeWebsiteUrl(document.getElementById('yt-website') ? document.getElementById('yt-website').value.trim() : '');
    const contactEmail = document.getElementById('yt-email').value.trim();
    const negotiable = document.getElementById('yt-negotiable').value;
    const category = normalizeCategory(document.getElementById('yt-category') ? document.getElementById('yt-category').value : '');
    const pricing = calculatePricing(document.getElementById('yt-days').value || 7, 'youtuber');
    const days = pricing.days;
    if (!isValidYoutubeUrl(channelUrl)) {
        showToast('Please enter a valid YouTube channel URL (https://youtube.com/@yourchannel).', 'error');
        return;
    }

    const newWant = {
        id: 'want-' + Date.now(),
        ownerEmail: state.user ? state.user.email : '',
        availability: 'online',
        youtuberUsername: state.youtuberUsername || 'Creator',
        moneyWanted: formattedMoney,
        category,
        channelUrl,
        userWebsite,
        contactEmail,
        negotiable,
        days,
        pricePaid: pricing.total,
        createdAt: Date.now(),
        expiresAt: Date.now() + (days * MS_PER_DAY)
    };

    openPaymentModal('want', newWant, pricing);
}

// ==========================================
// 7. FLOW B: COMPANY ("HERE TO CREATE OFFERS")
// ==========================================

function submitCompanyUsername(e) {
    // Save company username and open sponsor creator window
    e.preventDefault();
    const val = document.getElementById('co-username-input').value.trim().replace(/^@+/, '');
    if (!val) return;
    if (isUsernameTaken(val, 'offer')) {
        showToast(`@${val} is already used by another sponsor. Try a different username.`, 'error');
        return;
    }
    state.companyUsername = val;
    updateNavbar();
    navigateTo('co-window');
}




function publishCompanyOffer(e) {
    // Build company sponsorship offer object and open payment modal
    e.preventDefault();
    const product = document.getElementById('co-product').value.trim();
    const rawBudget = document.getElementById('co-budget').value.trim();
    const budgetAmount = rawBudget.startsWith('$') ? rawBudget : `$${rawBudget}`;
    const subscribersRequired = document.getElementById('co-subs').value.trim();
    const videoType = document.getElementById('co-videotype').value;
    const businessEmail = document.getElementById('co-email').value.trim();
    const companyName = document.getElementById('co-name').value.trim();
    const category = normalizeCategory(document.getElementById('co-category') ? document.getElementById('co-category').value : '');
    const userWebsite = sanitizeWebsiteUrl(document.getElementById('co-website') ? document.getElementById('co-website').value.trim() : '');
    const pricing = calculatePricing(document.getElementById('co-days').value || 7, 'company');
    const days = pricing.days;

    const newOffer = {
        id: 'offer-' + Date.now(),
        ownerEmail: state.user ? state.user.email : '',
        availability: 'online',
        companyUsername: state.companyUsername || 'Sponsor',
        companyName,
        category,
        userWebsite,
        budgetAmount,
        product,
        subscribersRequired,
        videoType,
        businessEmail,
        days,
        pricePaid: pricing.total,
        createdAt: Date.now(),
        expiresAt: Date.now() + (days * MS_PER_DAY)
    };

    openPaymentModal('offer', newOffer, pricing);
}

// ==========================================
// 7.5 PAYMENT CHECKOUT FLOW
// ==========================================

function closePaymentModal() {
    // Close checkout modal and clear pending listing submission
    const modal = document.getElementById('payment-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    state.pendingSubmission = null;
}


function confirmAndPayListing(e) {
    // Finalize payment and publish the pending want or offer to the live feed
    e.preventDefault();
    if (!state.pendingSubmission) return;

    publishPendingSubmission();
}

function planForDays(days) {
    // Which plan a purchase counts as: 1-6 days = daily, 7-29 = weekly, 30+ = monthly
    return days >= 30 ? 'monthly' : days >= 7 ? 'weekly' : 'daily';
}

function recordSale(kind, item, pricing) {
    // Log one paid plan so the Revenue page can count plans and money even after the listing is gone
    const plan = planForDays(pricing.days);
    state.stats.plans[plan].count++;
    state.stats.plans[plan].amount += pricing.total;
    state.stats.kinds[kind]++;
    if (!state.settings.storeLogs) return; // detailed log (buyer email, listing) is switched off
    const methodEl = document.querySelector('input[name="pay-method"]:checked');
    state.sales.unshift({
        id: 'sale-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        kind,
        plan: planForDays(pricing.days),
        days: pricing.days,
        amount: pricing.total,
        tier: pricing.appliedTier,
        buyerEmail: state.user ? state.user.email : '',
        listingName: kind === 'want' ? '@' + item.youtuberUsername : item.companyName,
        method: methodEl ? methodEl.value : 'Card',
        at: Date.now()
    });
}

function publishPendingSubmission() {
    // Put the pending listing live (after payment, or straight away when free)
    if (!state.pendingSubmission) return;
    const { kind, item, pricing } = state.pendingSubmission;
    const isFree = pricing.total === 0;
    state.totalRevenueCollected += pricing.total;
    if (!isFree) recordSale(kind, item, pricing);
    closePaymentModal();

    const paidMsg = isFree ? 'Published free (owner account).' : `Payment of $${pricing.total} received!`;
    if (kind === 'want') {
        state.wants.unshift(item);
        showToast(`${paidMsg} Your creator wants are now live for ${pricing.days} day(s).`, 'success');
        navigateTo('marketplace', 'wants');
    } else {
        state.offers.unshift(item);
        showToast(`${paidMsg} Sponsorship offer published.`, 'success');
        navigateTo('co-thanks');
    }
}


// ==========================================
// 8. LIVE MARKETPLACE VIEW (OFFERS & WANTS)
// ==========================================



// ==========================================
// 9. INITIALIZE APP
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    loadState();
    if (state.user) state.currentView = 'role-select';
    updateNavbar();
    render();

    // Re-render read-only views every minute so expired listings disappear
    // and countdowns stay current (skips form views to avoid wiping input).
    setInterval(() => {
        if (state.currentView === 'marketplace' && document.activeElement && document.activeElement.id === 'marketplace-search') {
            onMarketplaceSearch(state.marketplaceSearch); // refresh results only, keep typing focus
        } else if (['home', 'marketplace', 'my-listings', 'co-window'].includes(state.currentView)) {
            render();
        }
    }, 60 * 1000);
});
