class TaskTools {
    constructor() {
        this.bdDistricts = window.TaskData ? window.TaskData.bdDistricts : [];
        this.bdThanasAndUpazilas = window.TaskData ? window.TaskData.bdThanasAndUpazilas : [];
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.sectionIds = ['home', 'phone', 'address', 'product'];

        this.init();
    }

    init() {
        this.applyTheme();
        this.enableSinglePageLayout();
        this.initEventListeners();
        this.initSectionObserver();
    }

    enableSinglePageLayout() {
        this.sectionIds.forEach((id) => {
            const section = document.getElementById(`${id}-page`);
            if (!section) return;
            section.style.display = 'block';
            section.classList.add('active-page');
        });

        this.setActiveNavLink('home');
    }

    initEventListeners() {
        // Navigation: stay on the same page and scroll to section.
        document.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = e.target.closest('.nav-link');
                const page = target ? target.getAttribute('data-page') : null;
                if (page) this.navigateToPage(page);
            });
        });

        // Theme Toggle
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) {
            themeBtn.addEventListener('click', () => this.toggleTheme());
        }

        // Action Buttons
        const buttons = {
            'btn-format-phone': () => this.formatPhoneNumber(),
            'btn-format-address': () => this.formatAddress(),
            'btn-format-product': () => this.formatProducts()
        };

        Object.entries(buttons).forEach(([id, handler]) => {
            const btn = document.getElementById(id);
            if (btn) btn.addEventListener('click', handler);
        });

        // Clear Buttons
        document.querySelectorAll('.btn-clear').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const targetId = e.target.closest('.btn-clear').getAttribute('data-target');
                const input = document.getElementById(targetId);
                if (input) {
                    input.value = '';
                    input.focus();
                    // Hide relevant results
                    const resultSuffix = targetId.split('-')[0];
                    const resultDiv = document.getElementById(`${resultSuffix}-result`);
                    if (resultDiv) resultDiv.style.display = 'none';
                }
            });
        });

        // Copy buttons
        document.querySelectorAll('.copy-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const button = e.target.closest('.copy-btn');
                const targetId = button.getAttribute('data-target');
                this.copyToClipboard(targetId, button);
            });
        });

        // Auto-format on Enter for phone input
        const phoneInput = document.getElementById('phone-input');
        if (phoneInput) {
            phoneInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.formatPhoneNumber();
            });
        }
    }

    initSectionObserver() {
        if (!('IntersectionObserver' in window)) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visible.length === 0) return;

                const id = visible[0].target.id.replace('-page', '');
                this.setActiveNavLink(id);
            },
            {
                threshold: [0.25, 0.4, 0.6],
                rootMargin: '-90px 0px -40% 0px'
            }
        );

        this.sectionIds.forEach((id) => {
            const section = document.getElementById(`${id}-page`);
            if (section) observer.observe(section);
        });
    }

    setActiveNavLink(page) {
        document.querySelectorAll('.nav-link').forEach((l) => l.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
        if (activeLink) activeLink.classList.add('active');
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', this.currentTheme);
        this.applyTheme();
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
    }

    navigateToPage(page) {
        const selectedPage = document.getElementById(`${page}-page`);
        if (!selectedPage) return;

        selectedPage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        this.setActiveNavLink(page);
    }

    formatPhoneNumber() {
        const input = document.getElementById('phone-input');
        let phone = input.value.trim();

        if (!phone) {
            this.showToast('Please enter a phone number', 'error');
            return;
        }

        // Remove non-digits and normalize common BD number variants.
        let digits = phone.replace(/\D/g, '');

        if (digits.startsWith('880')) {
            digits = '0' + digits.substring(3);
        } else if (digits.length === 10 && !digits.startsWith('0')) {
            // Assume missing leading zero for BD numbers if 10 digits.
            digits = '0' + digits;
        }

        this.displayResult('phone', digits);
    }

    formatAddress() {
        const input = document.getElementById('address-input');
        const rawAddress = input.value.trim();

        if (!rawAddress) {
            this.showToast('Please enter an address', 'error');
            return;
        }

        const extraction = this.improvedLocationExtraction(rawAddress);

        // Assemble formatted string
        let parts = [extraction.cleanedAddress];
        if (extraction.thana) parts.push(extraction.thana);
        if (extraction.district) parts.push(extraction.district);

        // Standardize separators and casing
        const formatted = parts
            .filter((p) => p && p.trim().length > 0)
            .map((p) => this.toTitleCase(p.trim()))
            .join(', ')
            .replace(/,(\s*,)+/g, ',')
            .trim();

        this.displayResult('address', formatted);

        // Show extraction info
        const infoDiv = document.getElementById('extraction-info');
        if (infoDiv) {
            infoDiv.style.display = extraction.thana || extraction.district ? 'block' : 'none';
            const thanaEl = document.getElementById('extracted-thana');
            const distEl = document.getElementById('extracted-district');
            if (thanaEl) thanaEl.innerHTML = `<strong>Thana/Upazila:</strong> <span>${extraction.thana || 'Not found'}</span>`;
            if (distEl) distEl.innerHTML = `<strong>District:</strong> <span>${extraction.district || 'Not found'}</span>`;
        }
    }

    improvedLocationExtraction(address) {
        let currentAddress = address;
        let foundThana = null;
        let foundDistrict = null;

        const normalize = (str) => str.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
        const normalizedAddress = normalize(address);

        // 1. Match District (using word boundaries to avoid partial matches)
        const sortedDistricts = [...this.bdDistricts].sort((a, b) => b.length - a.length);
        for (const dist of sortedDistricts) {
            const regex = new RegExp(`\\b${dist}\\b`, 'i');
            if (regex.test(normalizedAddress)) {
                foundDistrict = dist;
                // Remove from current address
                currentAddress = currentAddress.replace(new RegExp(`\\s*[,]?\\s*\\b${dist}\\b`, 'gi'), '');
                break;
            }
        }

        // 2. Match Thana
        const sortedThanas = [...this.bdThanasAndUpazilas].sort((a, b) => b.length - a.length);
        for (const thana of sortedThanas) {
            const regex = new RegExp(`\\b${thana}\\b`, 'i');
            if (regex.test(normalizedAddress)) {
                foundThana = thana;
                currentAddress = currentAddress.replace(new RegExp(`\\s*[,]?\\s*\\b${thana}\\b`, 'gi'), '');
                break;
            }
        }

        // Clean up remaining noise
        currentAddress = currentAddress
            .replace(/\b(district|dist|thana|upazila|upozila|upozilla|sub-district)\b/gi, '')
            .replace(/,+/g, ',')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/^,|,$/g, '');

        if (!currentAddress || currentAddress === ',') currentAddress = address;

        return { cleanedAddress: currentAddress, thana: foundThana, district: foundDistrict };
    }

    formatProducts() {
        const input = document.getElementById('product-input');
        const text = input.value.trim();

        if (!text) {
            this.showToast('Please enter product data', 'error');
            return;
        }

        const lines = text.split('\n').map((l) => l.trim()).filter((l) => l !== '');
        const products = [];

        let i = 0;
        while (i < lines.length) {
            const line = lines[i];

            // Skip noise
            if (/à§³|Select a Size|Total|Price|Qty/i.test(line)) {
                i++;
                continue;
            }

            // Look for "Name - Size" or just "Name"
            // Pattern: [Anything] [Optional Delimiter] [Size like XL, 34, M, S]
            const sizeRegex = /^(.*?)\s*[\-\u2013\u2014]\s*([A-Za-z0-9\s]{1,10})$/;
            const match = line.match(sizeRegex);

            let name = line;
            let size = 'N/A';
            let code = 'N/A';

            if (match) {
                name = match[1].trim();
                size = match[2].trim();
            }

            // Check next lines for codes like 101-0200-067
            let foundCode = false;
            for (let j = 1; j <= 2 && i + j < lines.length; j++) {
                const nextLine = lines[i + j].trim();
                if (/^[\d-]+$/.test(nextLine) && nextLine.includes('-')) {
                    code = nextLine;
                    i += j; // Advance main loop
                    foundCode = true;
                    break;
                }
            }

            if (foundCode || size !== 'N/A') {
                products.push(`${name} - ${size} - ${code}`);
            }
            i++;
        }

        const resultDiv = document.getElementById('product-result');
        const outputBox = document.getElementById('product-output');

        if (products.length > 0) {
            const resultText = products.map((p) => `${p};`).join(' ');
            if (outputBox) outputBox.textContent = resultText;
            this.showToast(`Successfully formatted ${products.length} products!`);
        } else {
            if (outputBox) outputBox.textContent = 'No valid products detected. Check format.';
            this.showToast('Could not parse products', 'error');
        }

        if (resultDiv) {
            resultDiv.style.display = 'block';
            resultDiv.classList.add('fade-in');
        }
    }

    displayResult(type, value) {
        const container = document.getElementById(`${type}-result`);
        const valueEl = document.getElementById(`${type}-result-value`);

        if (valueEl) valueEl.textContent = value;
        if (container) {
            container.style.display = 'block';
            container.classList.add('fade-in');
        }

        this.showToast('Formatted successfully!');
    }

    copyToClipboard(targetId, btn) {
        const el = document.getElementById(targetId);
        if (!el) return;

        const text = el.textContent || el.value;

        navigator.clipboard.writeText(text)
            .then(() => {
                this.showToast('Copied to clipboard!');

                // Visual feedback on button
                const icon = btn.querySelector('i');
                const originalClass = icon.className;
                icon.className = 'fas fa-check';
                btn.classList.add('success');

                setTimeout(() => {
                    icon.className = originalClass;
                    btn.classList.remove('success');
                }, 2000);
            })
            .catch(() => {
                this.showToast('Copy failed', 'error');
            });
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (!toast) return;

        const span = toast.querySelector('span');
        const icon = toast.querySelector('i');

        if (span) span.textContent = message;
        if (icon) {
            icon.className = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
        }

        toast.className = `toast show ${type}`;
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    toTitleCase(str) {
        return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    }
}

// Global Nav helper
window.navigateToTool = (page) => (window.app ? window.app.navigateToPage(page) : null);

document.addEventListener('DOMContentLoaded', () => {
    window.app = new TaskTools();
});
