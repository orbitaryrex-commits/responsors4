// ==========================================
// VIEWS: every screen and component. Logic lives in app.js and addons.js.
// ==========================================
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const initialOf = (s) => escapeHtml(String(s || '?').slice(0, 1).toUpperCase());

function fieldHtml(id, label, control, extra = '') {
    return `<div class="field ${extra}"><label for="${id}">${label}</label>${control}</div>`;
}
function inputHtml(id, attrs, prefix = '') {
    const input = `<input class="input" id="${id}" ${attrs}>`;
    return prefix ? `<div class="affix"><i>${prefix}</i>${input}</div>` : input;
}
const optional = '<span class="hint">(optional)</span>';

function categoryFieldHtml(prefix) {
    return fieldHtml(`${prefix}-category`, `Category ${optional}`, `
        ${inputHtml(`${prefix}-category`, `type="text" maxlength="30" list="${prefix}-category-list" autocomplete="off" placeholder="Type one or pick a suggestion"`)}
        <datalist id="${prefix}-category-list">${CATEGORY_SUGGESTIONS.map(c => `<option value="${escapeHtml(c)}"></option>`).join('')}</datalist>`);
}

function categoryChipHtml(category) {
    const c = normalizeCategory(category);
    return c ? `<span class="badge">${escapeHtml(c)}</span>` : '';
}

// ---------- chrome ----------
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.translate = '0 8px';
        setTimeout(() => toast.remove(), 300);
    }, 3800);
}

function highlightNav() {
    const key = state.currentView === 'marketplace' ? state.marketplaceTab : state.currentView;
    document.querySelectorAll('[data-nav]').forEach(b => {
        if (b.dataset.nav === key) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
    });
}

function updateNavbar() {
    const signedIn = !!state.user;
    document.getElementById('nav-links').classList.toggle('hidden', !signedIn);
    document.getElementById('mobile-nav-links').classList.toggle('hidden', !signedIn);
    ['nav-btn-owner', 'mobile-nav-btn-owner', 'nav-btn-revenue', 'mobile-nav-btn-revenue'].forEach(id => {
        document.getElementById(id).classList.toggle('hidden', !isOwner());
    });
    const area = document.getElementById('nav-account-area');
    if (!signedIn) {
        area.innerHTML = '<button type="button" class="btn btn-primary btn-sm" onclick="openGoogleModal()">Log in</button>';
        return;
    }
    const name = state.role === 'youtuber' && state.youtuberUsername ? `@${state.youtuberUsername}`
        : state.role === 'company' && state.companyUsername ? `@${state.companyUsername}`
        : state.user.name;
    area.innerHTML = `
        <div class="who"><span class="avatar">${escapeHtml(state.user.initials)}</span><span>${escapeHtml(name)}</span></div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="logoutUser()">Sign out</button>`;
}

// ---------- sign in ----------
function togglePasswordVisibility(inputId, buttonId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    const button = document.getElementById(buttonId);
    if (button) button.textContent = show ? 'Hide' : 'Show';
}

function updatePasswordStrengthMeter() {
    const input = document.getElementById('auth-password-input');
    const label = document.getElementById('password-strength-label');
    if (!input || !label) return;
    const pw = input.value || '';
    const score = [pw.length >= 6, pw.length >= 10, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
    label.textContent = 'Strength: ' + (!pw ? 'none' : score <= 2 ? 'weak' : score <= 3 ? 'medium' : 'strong');
    const button = document.getElementById('auth-eye-icon');
    if (button) button.textContent = input.type === 'password' ? 'Show' : 'Hide';
}

function setAuthMode(mode) {
    state.authMode = mode === 'signup' ? 'signup' : 'login';
    const signup = state.authMode === 'signup';
    document.getElementById('auth-mode-login-btn').setAttribute('aria-pressed', String(!signup));
    document.getElementById('auth-mode-signup-btn').setAttribute('aria-pressed', String(signup));
    document.getElementById('signup-legal-consent-wrapper').classList.toggle('hidden', !signup);
    document.getElementById('signup-legal-checkbox').required = signup;
    document.getElementById('auth-mode-helper').textContent = signup
        ? 'Create a new account with your email and a password.'
        : 'Log in to an account you already have.';
    document.getElementById('auth-submit-btn').textContent = signup ? 'Create account' : 'Log in';
}

function generateStrongPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    const random = crypto.getRandomValues(new Uint32Array(12));
    const input = document.getElementById('auth-password-input');
    if (!input) return;
    input.value = Array.from(random, n => chars[n % chars.length]).join('');
    input.type = 'text';
    updatePasswordStrengthMeter();
    showToast('Strong password generated. Save it somewhere safe.', 'info');
}

// ---------- home and role ----------
function renderHomeView() {
    const offers = getActiveItems(state.offers), wants = getActiveItems(state.wants);
    const mixed = [];
    for (let i = 0; i < 5; i++) {
        if (offers[i]) mixed.push({ tab: 'offers', name: offers[i].companyName, amount: offers[i].budgetAmount });
        if (wants[i]) mixed.push({ tab: 'wants', name: '@' + wants[i].youtuberUsername, amount: wants[i].moneyWanted });
    }
    const shown = mixed.slice(0, 5);
    const shade = 5 - shown.length;
    const stack = shown.map((x, i) => `
        <button type="button" class="capsule c${i + shade}" style="--i:${i}" onclick="navigateTo('marketplace', '${x.tab}')">
            <span>${escapeHtml(x.name)}</span><b>${escapeHtml(String(x.amount || '').split('/')[0].trim())}</b>
        </button>`).join('');

    return `
        <section class="hero">
            <div>
                <h1>Stop chasing sponsors. Let them appoint you.</h1>
                <p>Creators post their rate. Companies post their budget. Pick a listing and contact each other directly.</p>
                <div class="actions">
                    ${state.user
                        ? '<button type="button" class="btn btn-primary" onclick="navigateTo(\'role-select\')">Go to your dashboard</button>'
                        : '<button type="button" class="btn btn-primary" onclick="openGoogleModal(\'signup\')">Create free account</button>'}
                    <button type="button" class="btn btn-ghost" onclick="navigateTo('marketplace', 'offers')">See ${plural(offers.length + wants.length, 'live listing')}</button>
                </div>
            </div>
            <div class="capsules" aria-label="Live listings right now">
                ${stack}
                <button type="button" class="capsule front" style="--i:${shown.length}" onclick="${state.user ? "navigateTo('role-select')" : "openGoogleModal('signup')"}">
                    <span>Add your listing</span><b>+</b>
                </button>
            </div>
        </section>
        <section class="how">
            <div><h2>For YouTubers</h2><p>Share your channel, name your price, and let sponsors reach out to you.</p></div>
            <div><h2>For companies</h2><p>Post an offer for Shorts or long videos with your budget and subscriber requirement.</p></div>
            <div><h2>Pay for the days you need</h2><p>Choose daily, weekly or monthly visibility. Listings remove themselves when the time is up.</p></div>
        </section>`;
}

function renderRoleSelectView() {
    return `
        <div class="center">
            <h1>What brings you here?</h1>
            <p class="muted" style="margin-top:12px">Signed in as ${state.user ? escapeHtml(state.user.email) : 'guest'}. You can switch at any time.</p>
        </div>
        <div class="roles">
            <button type="button" class="role role-creator" onclick="selectRole('youtuber')">
                <h2>I'm a creator looking for offers</h2>
                <p>Post your channel and sponsorship rate, then browse brand deals that are open now.</p>
                <span class="btn btn-primary go">Start as a creator</span>
            </button>
            <button type="button" class="role role-sponsor" onclick="selectRole('company')">
                <h2>I'm a sponsor creating offers</h2>
                <p>Set your budget, video format and subscriber requirement, then appoint YouTubers.</p>
                <span class="btn btn-primary go">Start as a sponsor</span>
            </button>
        </div>`;
}

// ---------- usernames ----------
function usernameViewHtml({ id, submit, value, title, intro, label, placeholder, button }) {
    return `
        <div class="narrow">
            <button type="button" class="back" onclick="navigateTo('role-select')">Back to role choice</button>
            <div class="card">
                <h1>${title}</h1>
                <p class="muted" style="margin-top:12px">${intro}</p>
                <form class="form" onsubmit="${submit}(event)">
                    <p class="notice notice-warn"><strong>You can set this only once.</strong> After you continue, your username is locked.</p>
                    ${fieldHtml(id, label, inputHtml(id, `type="text" required minlength="2" maxlength="30" autocomplete="off" pattern="@?[A-Za-z0-9_.]{2,30}" title="Letters, numbers, underscore and dot only" value="${escapeHtml(value)}" placeholder="${placeholder}"`, '@'))}
                    <button type="submit" class="btn btn-primary btn-block">${button}</button>
                </form>
            </div>
        </div>`;
}
function renderYoutuberUsernameView() {
    return usernameViewHtml({ id: 'yt-username-input', submit: 'submitYoutuberUsername', value: state.youtuberUsername,
        title: 'Pick your creator username', intro: "Make it unique, because you are. Sponsors will see this name.",
        label: 'Creator username', placeholder: 'UltraCreator99', button: 'Continue' });
}
function renderCompanyUsernameView() {
    return usernameViewHtml({ id: 'co-username-input', submit: 'submitCompanyUsername', value: state.companyUsername,
        title: 'Pick your sponsor username', intro: 'You will manage your sponsorship offers under this name.',
        label: 'Sponsor or brand username', placeholder: 'NovaTech_Sponsors', button: 'Open sponsor studio' });
}

// ---------- listing forms ----------
function durationHtml(prefix, updater) {
    return `
        <div class="plan">
            <div class="field">
                <label for="${prefix}-days">How many days should it stay live?</label>
                <div class="days">
                    ${[1, 7, 30].map(d => `<button type="button" class="btn btn-ghost btn-sm" onclick="setInputDays('${prefix}-days', ${d}, '${prefix}')">${plural(d, 'day')}</button>`).join('')}
                    <input class="input" id="${prefix}-days" type="number" min="1" max="365" value="7" required oninput="${updater}()">
                </div>
            </div>
            <div id="${prefix}-price-breakdown" aria-live="polite"></div>
        </div>`;
}

function priceBreakdownHtml(p) {
    const tier = (name, price, on) => `<div class="tier ${on ? 'on' : ''}">${name}<b>$${price}</b></div>`;
    return `
        <div class="total"><span class="small muted">${escapeHtml(p.appliedTier)}</span><span><strong>$${p.total}</strong> <span class="muted">for ${plural(p.days, 'day')}</span></span></div>
        <div class="tiers">${tier('Per day', p.dailyRate, p.days < 7)}${tier('Per week', p.weeklyRate, p.days >= 7 && p.days < 30)}${tier('Per month', p.monthlyRate, p.days >= 30)}</div>`;
}

function updatePricePreview(prefix, type, freeLabel, noun) {
    const days = document.getElementById(`${prefix}-days`), box = document.getElementById(`${prefix}-price-breakdown`);
    if (!days || !box) return;
    const pricing = calculatePricing(days.value, type);
    const label = document.getElementById(`${prefix}-publish-btn`);
    if (label) label.textContent = pricing.total === 0 ? freeLabel : `Pay $${pricing.total} and publish ${noun}`;
    box.innerHTML = priceBreakdownHtml(pricing);
}
function updateYoutuberPricePreview() { updatePricePreview('yt', 'youtuber', 'Publish listing for free', 'listing'); }
function updateCompanyPricePreview() { updatePricePreview('co', 'company', 'Publish offer for free', 'offer'); }

function renderYoutuberWantsView() {
    return `
        <div class="medium">
            <div class="page-head">
                <div><h1>Become rich</h1><p>Set your terms, @${escapeHtml(state.youtuberUsername)}, or jump straight to brand deals.</p></div>
                <button type="button" class="btn btn-ghost" onclick="navigateTo('marketplace', 'offers')">Show offers</button>
            </div>
            <div class="card">
                <h2>Your creator listing</h2>
                <form id="yt-wants-form" class="form" onsubmit="publishYoutuberWants(event)">
                    <div class="cols">
                        ${fieldHtml('yt-money', 'How much do you want?', inputHtml('yt-money', 'type="text" required placeholder="500 or 500 / video"', '$'))}
                        ${fieldHtml('yt-url', 'Channel URL', inputHtml('yt-url', 'type="url" required placeholder="https://youtube.com/@yourchannel"'))}
                        ${fieldHtml('yt-website', `Your website ${optional}`, inputHtml('yt-website', 'type="url" placeholder="https://yourwebsite.com"'), 'wide')}
                        ${categoryFieldHtml('yt')}
                        ${fieldHtml('yt-email', 'Contact email', inputHtml('yt-email', `type="email" required value="${state.user ? escapeHtml(state.user.email) : ''}" placeholder="you@gmail.com"`))}
                        ${fieldHtml('yt-negotiable', 'Is your price negotiable?', `<select class="input" id="yt-negotiable">
                            <option value="Negotiable">Yes, negotiable</option><option value="Fixed Price">No, fixed price</option><option value="Open to Product + Cash">Open to product plus cash</option></select>`, 'wide')}
                    </div>
                    ${durationHtml('yt', 'updateYoutuberPricePreview')}
                    <button type="submit" id="yt-publish-btn" class="btn btn-primary btn-block">Pay and publish listing</button>
                </form>
            </div>
        </div>`;
}

function renderCompanyCreatorWindowView() {
    const mine = getMyListings().offers;
    return `
        <div class="page-head">
            <div><h1>Ready to sponsor YouTubers?</h1><p>Sponsor studio for @${escapeHtml(state.companyUsername)}. Publish an offer or browse creators who posted their rates.</p></div>
            <div class="actions">
                <button type="button" class="btn btn-primary" onclick="navigateTo('co-create')">Create offer</button>
                <button type="button" class="btn btn-ghost" onclick="navigateTo('marketplace', 'wants')">Browse creators (${getActiveItems(state.wants).length})</button>
            </div>
        </div>
        <h2 class="section-title">Your live offers (${mine.length})</h2>
        ${mine.length
            ? `<div class="grid">${mine.map(renderOfferCard).join('')}</div>`
            : '<div class="card empty"><h3>No offers yet</h3><p>Create your first offer and it will appear here.</p><button type="button" class="btn btn-primary" onclick="navigateTo(\'co-create\')">Create offer</button></div>'}`;
}

function renderCompanyCreateOfferView() {
    return `
        <div class="medium">
            <button type="button" class="back" onclick="navigateTo('co-window')">Back to sponsor studio</button>
            <div class="card">
                <h1>Describe your offer</h1>
                <form class="form" onsubmit="publishCompanyOffer(event)">
                    ${fieldHtml('co-product', 'About your product', '<textarea class="input" id="co-product" rows="4" required placeholder="What is it, and what kind of shoutout or integration do you want?"></textarea>')}
                    <div class="cols">
                        ${fieldHtml('co-name', 'Company name', inputHtml('co-name', 'type="text" required placeholder="Acme Tech Inc."'))}
                        ${fieldHtml('co-budget', "Amount you'll pay", inputHtml('co-budget', 'type="text" required placeholder="500 or 500 / video"', '$'))}
                        ${fieldHtml('co-subs', 'Subscribers required', inputHtml('co-subs', 'type="text" required placeholder="10K+ subscribers"'))}
                        ${fieldHtml('co-videotype', 'Video format', `<select class="input" id="co-videotype">
                            <option value="Short">Short (YouTube Shorts)</option><option value="Long Video">Long video (dedicated or mid-roll)</option><option value="Both (Short & Long)">Both short and long</option></select>`)}
                        ${fieldHtml('co-email', 'Business email', inputHtml('co-email', `type="email" required value="${state.user ? escapeHtml(state.user.email) : ''}" placeholder="partnerships@company.com"`))}
                        ${categoryFieldHtml('co')}
                        ${fieldHtml('co-website', `Product or company website ${optional}`, inputHtml('co-website', 'type="url" placeholder="https://yourcompany.com"'), 'wide')}
                    </div>
                    ${durationHtml('co', 'updateCompanyPricePreview')}
                    <button type="submit" id="co-publish-btn" class="btn btn-primary btn-block">Pay and publish offer</button>
                </form>
            </div>
        </div>`;
}

function renderCompanyThankYouView() {
    return `
        <div class="narrow">
            <div class="card center">
                <h1>Your offer is live</h1>
                <p class="muted" style="margin:14px auto 28px">Thank you. Creators looking for deals can see it now.</p>
                <div class="actions">
                    <button type="button" class="btn btn-primary" onclick="navigateTo('co-create')">Create another offer</button>
                    <button type="button" class="btn btn-ghost" onclick="navigateTo('marketplace', 'offers')">View marketplace</button>
                </div>
            </div>
        </div>`;
}

// ---------- checkout ----------
function openPaymentModal(kind, item, pricing) {
    state.pendingSubmission = { kind, item, pricing };
    if (pricing.total === 0) { publishPendingSubmission(); return; }
    const title = kind === 'want' ? `Creator listing (@${escapeHtml(item.youtuberUsername)})` : `Sponsor offer (${escapeHtml(item.companyName)})`;
    document.getElementById('payment-summary-box').innerHTML = `
        <p><strong>${title}</strong></p>
        <p class="small muted">${plural(pricing.days, 'day')}. ${escapeHtml(pricing.appliedTier)}</p>
        <div class="total" style="margin-bottom:0"><span>Total due</span><strong>$${pricing.total}.00</strong></div>`;
    document.getElementById('pay-submit-btn').textContent = `Pay $${pricing.total}.00 and publish`;
    document.querySelector('input[name="pay-method"][value="Card"]').checked = true;
    togglePaymentFields('Card');
    document.getElementById('payment-modal').classList.remove('hidden');
}

function togglePaymentFields(method) {
    const box = document.getElementById('payment-method-fields');
    if (!box) return;
    if (method === 'Card') {
        box.innerHTML = `
            ${fieldHtml('pay-card-number', 'Card number', inputHtml('pay-card-number', 'type="text" required maxlength="19" placeholder="4532 •••• •••• 8890"'))}
            <div class="pair">
                ${fieldHtml('pay-card-expiry', 'Expiry', inputHtml('pay-card-expiry', 'type="text" required maxlength="5" placeholder="09/28"'))}
                ${fieldHtml('pay-card-cvc', 'CVC', inputHtml('pay-card-cvc', 'type="password" required maxlength="4" placeholder="•••"'))}
            </div>`;
    } else if (method === 'UPI') {
        box.innerHTML = fieldHtml('pay-upi-id', 'UPI ID', inputHtml('pay-upi-id', 'type="text" required placeholder="yourname@okaxis"'));
    } else {
        box.innerHTML = `<p class="notice">Express checkout as <strong>${state.user ? escapeHtml(state.user.email) : 'Google Pay'}</strong></p>`;
    }
}

// ---------- marketplace ----------
function renderMarketplaceView() {
    const offers = getActiveItems(state.offers), wants = getActiveItems(state.wants);
    const isOffers = state.marketplaceTab === 'offers';
    const categories = [];
    (isOffers ? offers : wants).forEach(i => {
        const c = normalizeCategory(i.category);
        if (c && !categories.some(x => x.toLowerCase() === c.toLowerCase())) categories.push(c);
    });
    categories.sort((a, b) => a.localeCompare(b));
    const active = state.marketplaceCategory.toLowerCase();
    return `
        <div class="page-head">
            <div><h1>${isOffers ? 'Sponsorship offers' : 'Creators looking for sponsors'}</h1>
            <p>${isOffers ? 'Find a brand offer and apply to get appointed.' : 'Compare creator rates and appoint the one you want.'}</p></div>
            <div class="seg">
                <button type="button" aria-pressed="${isOffers}" onclick="navigateTo('marketplace', 'offers')">Offers (${offers.length})</button>
                <button type="button" aria-pressed="${!isOffers}" onclick="navigateTo('marketplace', 'wants')">Creators (${wants.length})</button>
            </div>
        </div>
        <div class="toolbar">
            <div class="search affix">
                <input class="input ${state.marketplaceSearch ? 'has-tail' : ''}" id="marketplace-search" type="search" maxlength="80" autocomplete="off" value="${escapeHtml(state.marketplaceSearch)}"
                    oninput="onMarketplaceSearch(this.value)" aria-label="${isOffers ? 'Search offers' : 'Search creators'}"
                    placeholder="${isOffers ? 'Search company, product, category or budget' : 'Search name, category or price'}">
                <button type="button" id="marketplace-search-clear" class="btn btn-ghost btn-sm tail ${state.marketplaceSearch ? '' : 'hidden'}" onclick="clearMarketplaceSearch()">Clear</button>
            </div>
            ${categories.length ? `
            <select class="input" id="category-filter" aria-label="Category" onchange="setMarketplaceCategory(this.value)">
                <option value="">All categories</option>
                ${categories.map(c => `<option value="${escapeHtml(c)}" ${c.toLowerCase() === active ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>` : ''}
        </div>
        <div id="marketplace-results">${renderMarketplaceResults()}</div>`;
}

function renderMarketplaceResults() {
    const { isOffersTab, all, shown } = getMarketplaceItems();
    const noun = isOffersTab ? 'offers' : 'creator listings';
    const filtered = state.marketplaceSearch.trim() || state.marketplaceCategory;
    if (!shown.length) {
        return `<div class="card empty"><h3>${filtered ? `No ${noun} match your search` : `No live ${noun} right now`}</h3>
            <p>${filtered ? 'Try different words or choose all categories.' : 'Publish the first one.'}</p>
            ${filtered ? '' : '<button type="button" class="btn btn-primary" onclick="state.user ? navigateTo(\'role-select\') : openGoogleModal()">Add a listing</button>'}</div>`;
    }
    return `${filtered ? `<p class="small muted" style="margin-bottom:12px">Showing ${shown.length} of ${all.length} ${noun}</p>` : ''}
        <div class="grid">${shown.map(i => isOffersTab ? renderOfferCard(i) : renderWantCard(i)).join('')}</div>`;
}

const statusTag = (online) => `<span class="badge ${online ? 'badge-on' : 'badge-off'}">${online ? 'Available' : 'Not available'}</span>`;
const siteLink = (url, label) => `<a class="small" href="${escapeHtml(safeHref(url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;

function contactHtml(kind, item, online) {
    const isWant = kind === 'want';
    if (state.revealedContacts[item.id]) {
        return `<div class="contact"><div><small>${isWant ? 'Creator email' : 'Business email'}</small>${escapeHtml(isWant ? item.contactEmail : item.businessEmail)}</div>
            <button type="button" class="btn btn-primary btn-sm" onclick="copyListingContact('${item.id}')">Copy</button></div>`;
    }
    return `<button type="button" class="btn btn-secondary btn-block" onclick="revealContact('${item.id}')" ${online ? '' : 'disabled title="This listing is offline"'}>${isWant ? 'Appoint creator' : 'Apply for this offer'}</button>`;
}

function listingHtml(kind, item, { amount, amountLabel, title, body }) {
    const online = (item.availability || 'online') === 'online';
    return `
        <article class="listing ${kind}">
            <div class="cap"><div><small>${amountLabel}</small><strong>${escapeHtml(amount || 'Negotiable')}</strong></div><span class="left">${formatRemainingDays(item.expiresAt)}</span></div>
            <div class="listing-body">
                <div class="tags">${statusTag(online)}${categoryChipHtml(item.category)}</div>
                <div>${title}</div>
                ${body}
                <div class="push">${contactHtml(kind, item, online)}${ownerCardControls(kind, item)}</div>
            </div>
        </article>`;
}

function renderOfferCard(offer) {
    return listingHtml('offer', offer, {
        amount: offer.budgetAmount, amountLabel: 'Sponsor pays',
        title: `<h3>${escapeHtml(offer.companyName)}</h3><p class="small muted">@${escapeHtml(offer.companyUsername)}</p>${offer.userWebsite ? siteLink(offer.userWebsite, offer.userWebsite) : ''}`,
        body: `<p class="small">${escapeHtml(offer.product)}</p>
            <dl class="facts"><div><dt>Format</dt><dd>${escapeHtml(offer.videoType)}</dd></div><div><dt>Subscribers needed</dt><dd>${escapeHtml(offer.subscribersRequired)}</dd></div></dl>`
    });
}

function renderWantCard(want) {
    return listingHtml('want', want, {
        amount: want.moneyWanted, amountLabel: 'Creator asks',
        title: `<h3>@${escapeHtml(want.youtuberUsername)}</h3>`,
        body: `<dl class="facts"><div><dt>Price</dt><dd>${escapeHtml(want.negotiable)}</dd></div>
            <div><dt>Channel</dt><dd>${siteLink(want.channelUrl, 'Open on YouTube')}</dd></div>
            ${want.userWebsite ? `<div><dt>Website</dt><dd>${siteLink(want.userWebsite, want.userWebsite)}</dd></div>` : ''}</dl>`
    });
}

// ---------- my listings ----------
function renderMyListingCard(kind, item) {
    const isWant = kind === 'want';
    const online = (item.availability || 'online') === 'online';
    return `
        <article class="listing ${kind}">
            <div class="cap"><div><small>${isWant ? 'You ask' : 'You pay'}</small><strong>${escapeHtml((isWant ? item.moneyWanted : item.budgetAmount) || 'Negotiable')}</strong></div><span class="left">${formatRemainingDays(item.expiresAt)}</span></div>
            <div class="listing-body">
                <div class="tags">${statusTag(online)}${categoryChipHtml(item.category)}</div>
                <h3>${escapeHtml(isWant ? '@' + item.youtuberUsername : item.companyName)}</h3>
                ${!isWant && item.product ? `<p class="small">${escapeHtml(item.product)}</p>` : ''}
                <dl class="facts"><div><dt>Contact</dt><dd>${escapeHtml((isWant ? item.contactEmail : item.businessEmail) || '-')}</dd></div>
                    <div><dt>Paid</dt><dd>$${item.pricePaid || 0} for ${item.days ? plural(item.days, 'day') : '-'}</dd></div></dl>
                <div class="push actions">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="setUserListingAvailability('${kind}', '${item.id}', '${online ? 'offline' : 'online'}')">${online ? 'Set offline' : 'Set online'}</button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="userRemoveListing('${kind}', '${item.id}')">Delete</button>
                </div>
            </div>
        </article>`;
}

function renderMyListingsView() {
    if (!state.user) {
        return '<div class="card empty narrow"><h2>Log in to see your listings</h2><p>Your listings appear here once you are logged in.</p><button type="button" class="btn btn-primary" onclick="openGoogleModal()">Log in</button></div>';
    }
    const mine = getMyListings();
    const total = mine.wants.length + mine.offers.length;
    const section = (title, items, kind) => items.length ? `<h2 class="section-title">${title} (${items.length})</h2><div class="grid">${items.map(i => renderMyListingCard(kind, i)).join('')}</div>` : '';
    return `
        <div class="page-head">
            <div><h1>My listings</h1><p>Switch a listing online or offline, or delete it. Expired listings disappear on their own.</p></div>
            <button type="button" class="btn btn-primary" onclick="navigateTo('role-select')">New listing</button>
        </div>
        ${total ? section('Creator listings', mine.wants, 'want') + section('Sponsor offers', mine.offers, 'offer')
            : '<div class="card empty"><h3>No live listings yet</h3><p>Publish a creator listing or a sponsor offer and it will show up here.</p><button type="button" class="btn btn-primary" onclick="navigateTo(\'role-select\')">Create a listing</button></div>'}`;
}

// ---------- owner ----------
function ownerCardControls(kind, item) {
    if (!isOwner()) return '';
    const online = (item.availability || 'online') === 'online';
    return `<div class="owner-strip"><span>Owner controls</span><div class="actions" style="gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" style="width:auto" onclick="ownerToggleListing('${kind}', '${item.id}')">${online ? 'Set offline' : 'Set online'}</button>
        <button type="button" class="btn btn-danger btn-sm" style="width:auto" onclick="ownerRemoveListing('${kind}', '${item.id}')">Remove</button></div></div>`;
}

function renderOwnerListingRow(kind, item) {
    const isWant = kind === 'want';
    const online = (item.availability || 'online') === 'online';
    return `<tr>
        <td><span class="badge">${isWant ? 'Creator' : 'Offer'}</span></td>
        <td><strong>${escapeHtml(isWant ? '@' + item.youtuberUsername : item.companyName + ' (@' + item.companyUsername + ')')}</strong><small>${escapeHtml(item.category || 'No category')}</small></td>
        <td>${escapeHtml((isWant ? item.moneyWanted : item.budgetAmount) || '-')}</td>
        <td>${escapeHtml(item.ownerEmail || '-')}<small>${escapeHtml((isWant ? item.contactEmail : item.businessEmail) || '')}</small></td>
        <td>$${item.pricePaid || 0}<small>${formatRemainingDays(item.expiresAt)}</small></td>
        <td class="end"><button type="button" class="btn btn-ghost btn-sm" onclick="ownerToggleListing('${kind}', '${item.id}')">${online ? 'Online' : 'Offline'}</button>
            <button type="button" class="btn btn-danger btn-sm" onclick="ownerRemoveListing('${kind}', '${item.id}')">Remove</button></td>
    </tr>`;
}

const statHtml = (label, value, sub = '') => `<div class="stat"><span>${label}</span><strong>${value}</strong>${sub ? `<span>${sub}</span>` : ''}</div>`;
const tableHtml = (heads, rows) => `<div class="table-wrap"><table><thead><tr>${heads.map((h, i) => `<th class="${h === 'Actions' || h === 'Action' ? 'end' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;

function renderOwnerView() {
    const wants = getActiveItems(state.wants), offers = getActiveItems(state.offers);
    const accounts = Object.entries(state.userCredentials || {});
    const liveValue = [...wants, ...offers].reduce((t, i) => t + (i.pricePaid || 0), 0);
    const count = wants.length + offers.length;
    return `
        <div class="page-head">
            <div><h1>Control room</h1><p>Owner: ${escapeHtml(state.user.email)}. Take down anything that breaks the Terms.</p></div>
            <button type="button" class="btn btn-primary" onclick="navigateTo('revenue')">Revenue and payouts</button>
        </div>
        <div class="stats">${statHtml('Collected at checkout', '$' + state.totalRevenueCollected)}${statHtml('Value of live listings', '$' + liveValue)}${statHtml('Live listings', count)}${statHtml('Accounts', accounts.length)}</div>
        <div class="stack">
            <!--owner-extra-->
            <div class="card"><h2>Live listings (${count})</h2>
                ${count ? tableHtml(['Type', 'Name', 'Amount', 'Owner and contact', 'Paid', 'Actions'], offers.map(o => renderOwnerListingRow('offer', o)).join('') + wants.map(w => renderOwnerListingRow('want', w)).join('')) : '<p class="muted">No live listings.</p>'}</div>
            <div class="card"><h2>Accounts (${accounts.length})</h2>
                ${accounts.length ? tableHtml(['Email', 'Name', 'Role', 'Joined'], accounts.map(([email, c]) => `<tr><td>${escapeHtml(email)}</td><td>${escapeHtml(c.name)}</td><td>${OWNER_EMAILS.includes(email) ? 'Owner' : 'User'}</td><td>${c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : '-'}</td></tr>`).join('')) : '<p class="muted">No accounts yet.</p>'}</div>
        </div>`;
}

function renderRevenueView() {
    const sales = Array.isArray(state.sales) ? state.sales : [];
    const sum = (a) => a.reduce((t, x) => t + (x.amount || 0), 0);
    const tracked = sum(sales);
    const earlier = Math.max(0, (state.totalRevenueCollected || 0) - tracked);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const plans = state.stats.plans;
    const bought = plans.daily.count + plans.weekly.count + plans.monthly.count;
    const payout = state.payout || {};
    const hasPayout = PAYOUT_FIELDS.some(f => payout[f.key]);
    const toggle = (key, title, desc) => `<div class="row"><div><strong>${title}</strong><p class="small muted">${desc}</p></div>
        <button type="button" class="switch" role="switch" aria-label="${title}" aria-checked="${state.settings[key]}" onclick="toggleOwnerSetting('${key}')"><span></span></button></div>`;
    return `
        <button type="button" class="back" onclick="navigateTo('owner')">Back to control room</button>
        <div class="page-head"><div><h1>Revenue</h1><p>Money collected, plans bought and where you are paid.</p></div></div>
        <div class="stats">${statHtml('Total revenue', '$' + (tracked + earlier), earlier ? `Includes $${earlier} from before tracking` : '')}${statHtml('Last 30 days', '$' + sum(sales.filter(x => x.at >= Date.now() - 30 * MS_PER_DAY)))}${statHtml('Today', '$' + sum(sales.filter(x => x.at >= today.getTime())))}${statHtml('Plans bought', bought, `${state.stats.kinds.want} creator, ${state.stats.kinds.offer} sponsor`)}</div>
        <div class="stats">${[['daily', 'Daily plans', '1 to 6 days'], ['weekly', 'Weekly plans', '7 to 29 days'], ['monthly', 'Monthly plans', '30 days or more']].map(([k, n, h]) => statHtml(n, plans[k].count, `${h}, $${plans[k].amount} earned`)).join('')}</div>
        <div class="stack">
            <div class="card">
                <h2>Payout address</h2>
                <p class="small muted">Where your money should arrive. Fill in any you use. ${hasPayout ? 'Details are saved.' : 'Nothing is set yet.'}</p>
                ${hasPayout ? `<div class="rows">${PAYOUT_FIELDS.filter(f => payout[f.key]).map(f => `<div class="row"><div><p class="small muted">${f.label}</p><strong>${escapeHtml(f.key === 'bankAccount' ? maskMiddle(payout[f.key]) : payout[f.key])}</strong></div><button type="button" class="btn btn-ghost btn-sm" onclick="copyPayoutField('${f.key}')">Copy</button></div>`).join('')}</div>` : ''}
                <form class="form" onsubmit="savePayoutAddress(event)">
                    <div class="cols">${PAYOUT_FIELDS.map(f => fieldHtml('payout-' + f.key, f.label, inputHtml('payout-' + f.key, `type="text" maxlength="120" autocomplete="off" value="${escapeHtml(payout[f.key] || '')}" placeholder="${escapeHtml(f.placeholder)}"`))).join('')}</div>
                    <div class="actions"><button type="submit" class="btn btn-primary">Save payout address</button>${hasPayout ? '<button type="button" class="btn btn-danger" onclick="clearPayoutAddress()">Clear</button>' : ''}</div>
                </form>
            </div>
            <div class="card">
                <h2>Logs and storage</h2>
                <p class="small muted">Card numbers, expiry, CVC and UPI IDs typed at checkout are never saved.</p>
                <div class="rows">${toggle('storeLogs', 'Store payment log', 'Buyer email, listing, method and date. Turning this off erases the log; totals still count.')}${toggle('storePayout', 'Save payout details on this device', 'When off, payout details last only until you close the tab.')}</div>
                <div class="actions" style="margin-top:16px"><button type="button" class="btn btn-ghost btn-sm" onclick="resetPaymentLog()">Erase payment log</button><button type="button" class="btn btn-danger btn-sm" onclick="resetRevenue()">Reset revenue to zero</button><button type="button" class="btn btn-danger btn-sm" onclick="wipeAllSiteData()">Wipe all site data</button></div>
            </div>
            <div class="card">
                <h2>Payments (${sales.length})</h2>
                ${sales.length ? tableHtml(['Date', 'Buyer', 'Listing', 'Plan', 'Method', 'Amount'], sales.map(x => `<tr><td>${new Date(x.at).toLocaleString()}</td><td>${escapeHtml(x.buyerEmail || '-')}</td><td>${escapeHtml(x.listingName || '')}<small>${x.kind === 'want' ? 'Creator' : 'Offer'}</small></td><td>${escapeHtml(x.plan)}, ${plural(x.days, 'day')}</td><td>${escapeHtml(x.method || '')}</td><td>$${x.amount}</td></tr>`).join(''))
                    : `<p class="muted">${state.settings.storeLogs ? 'Payments appear here as people buy plans.' : 'The payment log is off, so individual payments are not kept.'}</p>`}
            </div>
        </div>`;
}
