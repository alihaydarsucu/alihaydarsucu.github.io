function setupLogoIntro() {
    const isAdminPage = /^\/(?:admin|yonetim)(?:\.html)?\/?$/i.test(window.location.pathname);
    if (isAdminPage) {
        document.documentElement.classList.add('logo-intro-ready');
        return;
    }

    let intro = document.getElementById('logo-intro');
    if (!intro) {
        intro = document.createElement('div');
        intro.className = 'logo-intro';
        intro.id = 'logo-intro';
        intro.setAttribute('aria-hidden', 'true');
        intro.innerHTML = `
            <svg viewBox="104 114 304 284" role="presentation" focusable="false">
                <defs>
                    <linearGradient id="logo-intro-amber" x1="0" y1="276" x2="0" y2="328" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stop-color="#FF8A55" />
                        <stop offset="1" stop-color="#FF6B35" />
                    </linearGradient>
                </defs>
                <path class="logo-intro-pulse"
                    d="M174.66 328 L223 328 L235 316 L235 288 L247 276 L265 276 L277 288 L277 316 L289 328 L337.34 328" />
                <path class="logo-intro-mark"
                    d="M127.53 374 L172.47 374 L278.47 138 L233.53 138 Z M339.53 374 L384.47 374 L278.47 138 L233.53 138 Z" />
            </svg>`;
        document.body.prepend(intro);
    }

    const prefersReducedMotion = window.matchMedia
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alreadyPlayed = false;

    try {
        alreadyPlayed = sessionStorage.getItem('logoIntroPlayed') === 'true';
        if (!alreadyPlayed && !prefersReducedMotion) {
            sessionStorage.setItem('logoIntroPlayed', 'true');
        }
    } catch (error) {
        // Play the intro if session storage is unavailable.
    }

    if (alreadyPlayed || prefersReducedMotion) {
        intro.remove();
        document.documentElement.classList.add('logo-intro-ready');
        return;
    }

    document.body.classList.add('logo-intro-active');
    intro.classList.add('is-active');
    document.documentElement.classList.add('logo-intro-ready');
    let introFinished = false;

    const finishIntro = () => {
        if (introFinished) return;
        introFinished = true;
        document.body.classList.add('logo-intro-revealing');
        intro.remove();
        document.body.classList.remove('logo-intro-active');
        window.setTimeout(() => {
            document.body.classList.remove('logo-intro-revealing');
        }, 520);
    };

    intro.addEventListener('animationend', (event) => {
        if (event.target === intro && event.animationName === 'logo-intro-dismiss') {
            finishIntro();
        }
    });
    window.setTimeout(finishIntro, 2500);
}

setupLogoIntro();

document.addEventListener('DOMContentLoaded', function() {
    // Basit site fonksiyonları
    initializePage();
    
    function initializePage() {
        setupDarkMode();
        setupMobileMenu();
        setupBackToTop();
        setupLanguageSwitcher();
        setupCVDownload();
        setupExperienceReadMoreButtons();
        setupProjectGalleries();
        setupMapReveal();
        setupBomPreview();

        // GitHub Projects sadece ilgili sayfalarda
        if (document.getElementById('repos')) {
            loadGitHubProjects();
        }

    }

    // Home hero: the Terranova warehouse map is uncovered by a BFS wavefront from the
    // robot's start cell. Reveal only grows (explored space is never unexplored).
    function setupMapReveal() {
        const canvas = document.querySelector('.hero-map canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const N = W * H;
        const BAND = 6; // frontier thickness in cells
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const img = new Image();
        img.onload = () => {
            const off = document.createElement('canvas');
            off.width = W;
            off.height = H;
            const octx = off.getContext('2d');
            octx.drawImage(img, 0, 0, W, H);
            const px = octx.getImageData(0, 0, W, H).data;
            const wall = new Uint8Array(N);
            for (let i = 0; i < N; i++) wall[i] = px[i * 4] < 128 ? 1 : 0;

            // Start in the lower-left room; step right until a free cell is found.
            let start = Math.round(H * 0.7) * W + Math.round(W * 0.3);
            while (start < N - 1 && wall[start]) start++;

            const dist = new Int32Array(N).fill(-1);
            const queue = new Int32Array(N);
            let head = 0;
            let tail = 0;
            dist[start] = 0;
            queue[tail++] = start;
            while (head < tail) {
                const c = queue[head++];
                const x = c % W;
                const d = dist[c] + 1;
                const nbrs = [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W];
                for (const nb of nbrs) {
                    if (nb < 0 || nb >= N || dist[nb] !== -1) continue;
                    dist[nb] = d;
                    if (!wall[nb]) queue[tail++] = nb; // walls are discovered, not expanded
                }
            }

            // Counting sort of discovered cells by distance.
            let maxDist = 0;
            for (let i = 0; i < N; i++) if (dist[i] > maxDist) maxDist = dist[i];
            const counts = new Int32Array(maxDist + 2);
            for (let i = 0; i < N; i++) if (dist[i] >= 0) counts[dist[i] + 1]++;
            for (let d = 1; d < counts.length; d++) counts[d] += counts[d - 1];
            const order = new Int32Array(counts[counts.length - 1]);
            const fill = counts.slice();
            for (let i = 0; i < N; i++) if (dist[i] >= 0) order[fill[dist[i]]++] = i;

            const out = ctx.createImageData(W, H);
            let colors;
            let revealed = 0; // cells painted
            let banded = 0;   // cells moved out of the frontier band
            let current = 0;
            let target = 0;

            const readColor = (name, alpha) => {
                const hex = getComputedStyle(document.body).getPropertyValue(name).trim().replace('#', '');
                const v = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
                return [(v >> 16) & 255, (v >> 8) & 255, v & 255, Math.round(alpha * 255)];
            };
            const setPx = (i, c) => {
                const o = i * 4;
                out.data[o] = c[0];
                out.data[o + 1] = c[1];
                out.data[o + 2] = c[2];
                out.data[o + 3] = c[3];
            };
            const settled = (i) => (wall[i] ? colors.wall : colors.free);

            const paint = (upTo) => {
                while (revealed < order.length && dist[order[revealed]] <= upTo) {
                    setPx(order[revealed], wall[order[revealed]] ? colors.wall : colors.front);
                    revealed++;
                }
                while (banded < revealed && dist[order[banded]] <= upTo - BAND) {
                    setPx(order[banded], settled(order[banded]));
                    banded++;
                }
                ctx.putImageData(out, 0, 0);
                ctx.fillStyle = `rgb(${colors.robot.slice(0, 3).join(',')})`;
                ctx.fillRect(start % W - 3, Math.floor(start / W) - 3, 7, 7);
            };

            const repaintAll = () => {
                colors = {
                    wall: readColor('--ink-2', 0.75),
                    free: readColor('--copper', 0.6),
                    front: readColor('--gold', 0.9),
                    robot: readColor('--gold-text', 1),
                };
                out.data.fill(0);
                revealed = 0;
                banded = 0;
                paint(Math.floor(current));
            };

            // Progress follows the map's own position: 15% once it peeks in, 100% when its top reaches 20% of the viewport.
            const scrollTarget = () => {
                const vh = window.innerHeight || 800;
                const top = canvas.getBoundingClientRect().top;
                const p = 0.15 + 0.85 * (vh - top) / (vh * 0.8);
                return Math.max(0.15, Math.min(1, p)) * maxDist;
            };

            let raf = 0;
            const tick = () => {
                raf = 0;
                const step = Math.max(1.5, (target - current) * 0.06);
                current = Math.min(target, current + step);
                paint(Math.floor(current));
                if (current < target) raf = requestAnimationFrame(tick);
            };
            const update = () => {
                target = Math.max(target, scrollTarget());
                if (reduceMotion) {
                    current = target;
                    paint(Math.floor(current));
                } else if (!raf) {
                    raf = requestAnimationFrame(tick);
                }
            };

            repaintAll();
            update();
            window.addEventListener('scroll', update, { passive: true });
            new MutationObserver(repaintAll).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        };
        img.src = canvas.dataset.map;
    }

    // Home BOM: hovering or focusing a row places that project's photo in the preview footprint.
    function setupBomPreview() {
        const preview = document.querySelector('.bom-preview');
        const table = document.querySelector('.bom');
        if (!preview || !table) return;
        const img = preview.querySelector('img');
        const caption = preview.querySelector('figcaption');
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        let preloaded = false;

        const place = (row) => {
            if (!row.dataset.photo) return;
            const ref = row.querySelector('.bom-ref').textContent.trim();
            if (preview.dataset.ref === ref) return;
            preview.dataset.ref = ref;
            img.src = row.dataset.photo;
            caption.textContent = row.querySelector('th').firstChild.textContent.trim();
            preview.classList.remove('is-placing');
            void preview.offsetWidth; // restart the placement animation
            preview.classList.add('is-placing');
        };

        table.addEventListener('pointerenter', () => {
            if (preloaded) return;
            preloaded = true;
            rows.forEach(row => { if (row.dataset.photo) new Image().src = row.dataset.photo; });
        });
        rows.forEach(row => {
            row.addEventListener('mouseenter', () => place(row));
            row.addEventListener('focusin', () => place(row));
        });
    }

    function setupDarkMode() {
        const darkModeEnabled = localStorage.getItem('darkMode') === 'enabled';
        if (darkModeEnabled) {
            document.body.classList.add('dark-mode');
        }
        syncHeaderLogo(darkModeEnabled);

        const darkModeToggle = document.querySelector('.theme-toggle input');
        const mobileDarkModeToggle = document.querySelector('.mobile-theme-toggle input');
        
        if (darkModeToggle) {
            darkModeToggle.checked = darkModeEnabled;
            darkModeToggle.addEventListener('change', function() {
                toggleDarkMode(this.checked, this);
            });
        }

        if (mobileDarkModeToggle) {
            mobileDarkModeToggle.checked = darkModeEnabled;
            mobileDarkModeToggle.addEventListener('change', function() {
                toggleDarkMode(this.checked, this);
            });
        }

        function syncHeaderLogo(isDark) {
            const src = isDark
                ? '/Images/Icons/icon-mark-dark.svg'
                : '/Images/Icons/icon-mark.svg';
            document.querySelectorAll('img.logo-img').forEach((img) => {
                img.src = src;
            });
        }

        function toggleDarkMode(enable, sourceInput) {
            const apply = () => {
                if (enable) {
                    document.body.classList.add('dark-mode');
                    try { localStorage.setItem('darkMode', 'enabled'); } catch (e) {}
                } else {
                    document.body.classList.remove('dark-mode');
                    try { localStorage.setItem('darkMode', 'disabled'); } catch (e) {}
                }

                syncHeaderLogo(enable);
                if (darkModeToggle) darkModeToggle.checked = enable;
                if (mobileDarkModeToggle) mobileDarkModeToggle.checked = enable;
            };

            const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            if (prefersReducedMotion || typeof document.startViewTransition !== 'function') {
                apply();
                return;
            }

            // Circular reveal expanding from whichever toggle was used.
            const originEl = (sourceInput && sourceInput.closest && sourceInput.closest('.theme-toggle'))
                || document.querySelector('.theme-toggle');

            if (originEl) {
                const rect = originEl.getBoundingClientRect();
                const x = rect.left + rect.width / 2;
                const y = rect.top + rect.height / 2;
                const radius = Math.hypot(
                    Math.max(x, window.innerWidth - x),
                    Math.max(y, window.innerHeight - y)
                );
                const root = document.documentElement;
                root.style.setProperty('--vt-x', x + 'px');
                root.style.setProperty('--vt-y', y + 'px');
                root.style.setProperty('--vt-r', radius + 'px');
            }

            try {
                document.startViewTransition(apply);
            } catch (error) {
                apply();
            }
        }
    }

    function setupMobileMenu() {
        const hamburger = document.querySelector('.hamburger-menu');
        const mobileMenu = document.querySelector('.mobile-menu');
        const mobileMenuOverlay = document.querySelector('.mobile-menu-overlay');
        const mobileMenuClose = document.querySelector('.mobile-menu-close');
        
        if (hamburger) {
            hamburger.addEventListener('click', openMobileMenu);
        }
        
        if (mobileMenuClose) {
            mobileMenuClose.addEventListener('click', closeMobileMenu);
        }
        
        if (mobileMenuOverlay) {
            mobileMenuOverlay.addEventListener('click', closeMobileMenu);
        }
        
        document.querySelectorAll('.mobile-nav-links a').forEach(item => {
            item.addEventListener('click', closeMobileMenu);
        });

        function openMobileMenu() {
            if (mobileMenu) mobileMenu.classList.add('active');
            if (mobileMenuOverlay) mobileMenuOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeMobileMenu() {
            if (mobileMenu) mobileMenu.classList.remove('active');
            if (mobileMenuOverlay) mobileMenuOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    function setupBackToTop() {
        const backToTopButton = document.querySelector('.back-to-top');
        if (backToTopButton) {
            window.addEventListener('scroll', function() {
                if (window.pageYOffset > 300) {
                    backToTopButton.classList.add('active');
                } else {
                    backToTopButton.classList.remove('active');
                }
            });

            backToTopButton.addEventListener('click', function(e) {
                e.preventDefault();
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });
        }
    }

    function setupLanguageSwitcher() {
        const languageOptions = document.querySelectorAll('.language-option');
        languageOptions.forEach(option => {
            option.addEventListener('click', function() {
                const selectedLang = this.textContent.trim();
                const currentPath = window.location.pathname;
                
                if (selectedLang === 'EN') {
                    // Türkçe'den İngilizce'ye geçiş
                    if (currentPath.includes('tr') || currentPath === '/tr') {
                        window.location.href = '/';
                    } else if (currentPath.includes('yetenekler') || currentPath === '/yetenekler') {
                        window.location.href = '/skills';
                    } else if (currentPath.includes('projeler') || currentPath === '/projeler') {
                        window.location.href = '/projects';
                    } else if (currentPath.includes('deneyim') || currentPath === '/deneyim') {
                        window.location.href = '/experience';
                    } else if (currentPath.includes('fotograflar') || currentPath === '/fotograflar') {
                        window.location.href = '/photos';
                    } else if (currentPath.includes('yonetim') || currentPath === '/yonetim') {
                        window.location.href = '/admin';
                    } else if (currentPath === '/yazilar' || currentPath === '/yazilar/' || currentPath.includes('blog-tr')) {
                        window.location.href = '/posts';
                    } else if (currentPath.startsWith('/yazilar/')) {
                        // Türkçe makale sayfasından İngilizce makale sayfasına
                        const slug = currentPath.replace('/yazilar/', '').replace('/', '');
                        window.location.href = `/article-en.html?slug=${encodeURIComponent(slug)}`;
                    }
                } else if (selectedLang === 'TR') {
                    // İngilizce'den Türkçe'ye geçiş
                    if (currentPath.includes('index') || currentPath === '/' || currentPath === '') {
                        window.location.href = '/tr';
                    } else if (currentPath.includes('skills') || currentPath === '/skills') {
                        window.location.href = '/yetenekler';
                    } else if (currentPath.includes('projects') || currentPath === '/projects') {
                        window.location.href = '/projeler';
                    } else if (currentPath.includes('experience') || currentPath === '/experience') {
                        window.location.href = '/deneyim';
                    } else if (currentPath.includes('photos') || currentPath === '/photos') {
                        window.location.href = '/fotograflar';
                    } else if (currentPath.includes('admin') || currentPath === '/admin') {
                        window.location.href = '/yonetim';
                    } else if (currentPath === '/posts' || currentPath === '/posts/' || currentPath.includes('blog')) {
                        window.location.href = '/yazilar';
                    } else if (currentPath.startsWith('/posts/')) {
                        // İngilizce makale sayfasından Türkçe makale sayfasına
                        const slug = currentPath.replace('/posts/', '').replace('/', '');
                        window.location.href = `/article-tr.html?slug=${encodeURIComponent(slug)}`;
                    }
                }
            });
        });
    }

    function setupCVDownload() {
        const cvBtn = document.getElementById('cv-download-btn');
        if (cvBtn) {
            updateCVLink();
        }
    }

    function setupExperienceReadMoreButtons() {
        const isTurkish = document.documentElement.lang === 'tr' || window.location.pathname.includes('/deneyim');

        const sections = [
            { selector: '#experience .experience-container', interval: 2, scope: isTurkish ? 'deneyim' : 'experience' },
            { selector: '#volunteering .experience-container', interval: 2, scope: isTurkish ? 'gönüllü öğeleri' : 'volunteer items' }
        ];

        sections.forEach(({ selector, interval, scope }) => {
            const container = document.querySelector(selector);
            if (!container) return;

            const cards = Array.from(container.children).filter(child => child.classList && child.classList.contains('experience-card'));
            if (cards.length <= interval) return;

            container.querySelectorAll('.experience-more-btn, .experience-preview-card').forEach(node => node.remove());
            cards.forEach(card => {
                card.classList.remove('is-hidden-experience');
                card.classList.remove('is-preview-experience');
            });

            const createPreviewCard = (sourceCard) => {
                const previewCard = sourceCard.cloneNode(true);
                previewCard.classList.add('experience-preview-card');
                previewCard.setAttribute('aria-hidden', 'true');
                previewCard.querySelectorAll('a, button').forEach(el => el.remove());
                previewCard.querySelectorAll('input, select, textarea').forEach(el => el.remove());
                previewCard.querySelectorAll('.experience-details ul').forEach(list => {
                    list.innerHTML = '';
                });
                return previewCard;
            };

            const attachGroup = (startIndex) => {
                const groupCards = cards.slice(startIndex, startIndex + interval);
                const nextStart = startIndex + interval;
                const hasMore = nextStart < cards.length;
                const nextCard = hasMore ? cards[nextStart] : null;
                const remainingCount = cards.length - nextStart;
                const teaserCount = Math.min(interval, remainingCount);

                groupCards.forEach(card => {
                    card.classList.remove('is-hidden-experience');
                    card.classList.remove('is-preview-experience');
                });

                if (!hasMore) return;

                const anchorCard = groupCards[groupCards.length - 1];
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'experience-more-btn';
                button.setAttribute('aria-label', isTurkish ? `${teaserCount} ${scope} daha göster` : `Show ${teaserCount} more ${scope}`);
                button.innerHTML = isTurkish
                    ? `${teaserCount} öğe daha göster <i class="fas fa-chevron-down" aria-hidden="true"></i>`
                    : `Show ${teaserCount} more <i class="fas fa-chevron-down" aria-hidden="true"></i>`;
                button.addEventListener('click', () => {
                    const preview = button.nextElementSibling;
                    if (preview && preview.classList.contains('experience-preview-card')) {
                        preview.remove();
                    }
                    button.remove();
                    cards.slice(nextStart, nextStart + interval).forEach(card => {
                        card.classList.remove('is-hidden-experience');
                    });
                    attachGroup(nextStart);
                });

                const previewCard = nextCard ? createPreviewCard(nextCard) : null;
                if (previewCard) {
                    nextCard.classList.add('is-hidden-experience');
                    anchorCard.insertAdjacentElement('afterend', button);
                    button.insertAdjacentElement('afterend', previewCard);
                    cards.slice(nextStart, nextStart + interval).forEach(card => {
                        if (card !== nextCard) {
                            card.classList.add('is-hidden-experience');
                        }
                    });
                } else {
                    anchorCard.insertAdjacentElement('afterend', button);
                }
            };

            cards.forEach((card, index) => {
                if (index >= interval) {
                    card.classList.add('is-hidden-experience');
                }
            });

            attachGroup(0);
        });
    }

    function setupProjectGalleries() {
        document.querySelectorAll('[data-project-gallery]').forEach(gallery => {
            const slides = Array.from(gallery.querySelectorAll('.project-gallery-slide'));
            const previous = gallery.querySelector('.project-gallery-prev');
            const next = gallery.querySelector('.project-gallery-next');
            const counter = gallery.querySelector('.project-gallery-counter');
            const track = gallery.querySelector('.project-gallery-slides');
            if (slides.length < 2) return;

            let currentIndex = 0;
            let returnTimer = null;

            const showSlide = (index, direction = null) => {
                currentIndex = (index + slides.length) % slides.length;
                slides.forEach((slide, slideIndex) => {
                    const active = slideIndex === currentIndex;
                    slide.classList.toggle('is-active', active);
                    slide.setAttribute('aria-hidden', String(!active));
                });
                if (track) track.style.transform = `translateX(-${currentIndex * 100}%)`;
                if (counter) counter.textContent = `${currentIndex + 1} / ${slides.length}`;
            };

            const clearReturnTimer = () => {
                if (returnTimer) {
                    window.clearTimeout(returnTimer);
                    returnTimer = null;
                }
            };

            const scheduleReturnToMain = () => {
                clearReturnTimer();
                returnTimer = window.setTimeout(() => {
                    returnTimer = null;
                    if (!gallery.matches(':hover')) showSlide(0);
                }, 3000);
            };

            previous?.addEventListener('click', () => {
                showSlide(currentIndex - 1, 'previous');
                scheduleReturnToMain();
            });
            next?.addEventListener('click', () => {
                showSlide(currentIndex + 1, 'next');
                scheduleReturnToMain();
            });
            gallery.addEventListener('pointerenter', clearReturnTimer);
            gallery.addEventListener('pointerleave', () => {
                if (currentIndex !== 0) scheduleReturnToMain();
            });
            gallery.addEventListener('keydown', event => {
                if (event.key === 'ArrowLeft') {
                    showSlide(currentIndex - 1, 'previous');
                    scheduleReturnToMain();
                }
                if (event.key === 'ArrowRight') {
                    showSlide(currentIndex + 1, 'next');
                    scheduleReturnToMain();
                }
            });

            showSlide(0);
        });
    }

    function updateCVLink() {
        // Try to get the latest CV file from Assets directory
        const cvBtn = document.getElementById('cv-download-btn');
        if (!cvBtn) return;

        // Check for newer CV files via GitHub API
        fetch('https://api.github.com/repos/alihaydarsucu/alihaydarsucu.github.io/contents/Assets')
            .then(response => response.json())
            .then(files => {
                // Find the most recent CV file
                const cvFiles = files.filter(file =>
                    /^AliHaydarSucu_CV_\d{2}_\d{2}_\d{4}\.pdf$/.test(file.name)
                );
                
                if (cvFiles.length > 0) {
                    cvFiles.sort((a, b) => {
                        const [, dayA, monthA, yearA] = a.name.match(/_(\d{2})_(\d{2})_(\d{4})\.pdf$/);
                        const [, dayB, monthB, yearB] = b.name.match(/_(\d{2})_(\d{2})_(\d{4})\.pdf$/);
                        return new Date(`${yearB}-${monthB}-${dayB}`) - new Date(`${yearA}-${monthA}-${dayA}`);
                    });
                    const latestCV = cvFiles[0];
                    cvBtn.href = `Assets/${latestCV.name}`;
                    
                    // Update the note with last update time
                    const cvNote = document.querySelector('.cv-note');
                    if (cvNote) {
                        const lastUpdate = new Date().toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                        });
                        cvNote.innerHTML = `<i class="fas fa-sync-alt"></i> CV automatically updated - Last: ${lastUpdate}`;
                    }
                }
            })
            .catch(error => {
                console.log('Using default CV link');
            });
    }

    // GitHub Projects fonksiyonları
    async function loadGitHubProjects() {
        try {
            const response = await fetch('https://api.github.com/users/alihaydarsucu/repos?sort=updated&per_page=20');
            const repos = await response.json();
            
            if (Array.isArray(repos)) {
                // Özel projeler - kendi GitHub'ımda olmayan ortak projeler
                const externalProjects = [
                    {
                        name: 'Pusula-GCS',
                        description: 'Custom-built Ground Control Station software for real-time communication with unmanned surface vehicles (USV). Features telemetry, mission planning, and interactive mapping.',
                        html_url: 'https://github.com/abdullah-aksoy/Pusula-GCS',
                        language: 'Python',
                        stargazers_count: 5,
                        updated_at: '2025-08-31T00:00:00Z',
                        fork: false
                    }
                    // Gelecekte eklenecek diğer external projeler buraya eklenebilir
                ];
                
                // GitHub repos ile external projeleri birleştir
                const allRepos = [...repos, ...externalProjects];
                displayRepos(allRepos);
                setupFilterButtons(allRepos);
            } else {
                document.getElementById('repos').innerHTML = '<p style="text-align: center;">GitHub projeleri yüklenemedi.</p>';
            }
        } catch (error) {
            console.error('GitHub repos fetch error:', error);
            document.getElementById('repos').innerHTML = '<p style="text-align: center;">GitHub projeleri yüklenemedi.</p>';
        }
    }

    function displayRepos(repos, filter = 'all') {
        const reposContainer = document.getElementById('repos');
        const filteredRepos = repos.filter(repo => {
            if (!repo || repo.fork) return false;
            if (isExcludedRepo(repo)) return false;

            if (filter === 'all') return true;

            const categories = categorizeRepo(repo);
            // Çoklu kategori desteği
            if (categories.includes(',')) {
                return categories.split(',').includes(filter);
            }
            return categories === filter;
        });

        reposContainer.innerHTML = filteredRepos.map(repo => `
            <div class="github-project-card" data-category="${categorizeRepo(repo)}">
                <div class="github-project-header">
                    <h3 class="github-project-title">
                        <a href="${repo.html_url}" target="_blank">${repo.name}</a>
                    </h3>
                </div>
                <p class="github-project-description">${repo.description || 'Açıklama bulunmuyor'}</p>
                <div class="github-project-meta">
                    ${repo.language ? `<span class="github-project-language"><span class="github-project-language-color" style="background-color: ${getLanguageColor(repo.language)}"></span>${repo.language}</span>` : ''}
                    <span class="github-project-stars"><i class="far fa-star" aria-hidden="true"></i> ${repo.stargazers_count}</span>
                    <span class="github-project-updated">${formatDate(repo.updated_at)}</span>
                </div>
            </div>
        `).join('');

        setTimeout(() => {
            document.querySelectorAll('.github-project-card').forEach((card, index) => {
                setTimeout(() => {
                    card.classList.add('show');
                }, index * 100);
            });
        }, 100);
    }

    function categorizeRepo(repo) {
        const name = repo.name.toLowerCase();
        const description = (repo.description || '').toLowerCase();
        const language = (repo.language || '').toLowerCase();
        
        // Özel projeler - hard coded kategoriler
        const specialProjects = {
            'pusula-gcs': 'systems',
            'burai-tech': 'systems',
            't3gemstone-bumin-ika': 'systems',
            'githubpuller': 'tools',
            'sucu': 'tools',
            'focuspath': 'tools',
            'customization': 'tools',
            'aybuturkdunyasi.com': 'web',
            'alihaydarsucu.github.io': 'web',
            // Gelecekte eklenecek özel projeler buraya eklenebilir
        };
        
        // Önce özel projeler kontrolü
        if (specialProjects[name]) {
            return specialProjects[name];
        }
        
        // Genel kategorizasyon kuralları
        if (name.includes('web') || name.includes('site') || name.includes('github.io') || language.includes('html') || language.includes('css') || language.includes('javascript')) {
            return 'web';
        }

        if (name.includes('puller') || name.includes('tool') || name.includes('desktop') || name.includes('focus') || name.includes('cli') || name.includes('custom') || description.includes('gtk4') || description.includes('libadwaita') || description.includes('qt') || description.includes('linux')) {
            return 'tools';
        }

        if (name.includes('llm') || name.includes('ai') || name.includes('agent') || description.includes('llm') || description.includes('ollama') || description.includes('langchain') || description.includes('pyside6') || description.includes('vosk') || name.includes('embedded') || name.includes('arduino') || description.includes('embedded') ||
            language.includes('c++') || language.includes('c') || language.includes('shell') || language.includes('makefile')) {
            return 'systems';
        }
        
        return 'other';
    }

    function isExcludedRepo(repo) {
        const repoName = (repo.name || '').toLowerCase();
        const ownerLogin = (repo.owner && repo.owner.login ? repo.owner.login : '').toLowerCase();

        // Exclude GitHub profile/config repos from project cards
        // - profile readme repo usually matches the username
        if (ownerLogin && repoName === ownerLogin) return true;

        // Common non-project repos
        if (repoName === '.github') return true;

        return false;
    }

    function getLanguageColor(language) {
        const colors = {
            'JavaScript': '#f1e05a',
            'Python': '#3572A5',
            'HTML': '#e34c26',
            'CSS': '#563d7c',
            'Java': '#b07219',
            'C++': '#f34b7d',
            'C': '#098b2a96',
            'Shell': '#89e051',
            'TypeScript': '#3178c6',
            'GLSL': '#569fcc'
        };
        return colors[language] || '#858585';
    }

    function formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        // Get current language from HTML lang attribute or URL
        const isTurkish = document.documentElement.lang === 'tr' || window.location.pathname.includes('/projeler') || window.location.pathname.includes('/deneyim');
        
        if (isTurkish) {
            if (diffDays === 1) return '1 gün önce';
            if (diffDays < 30) return `${diffDays} gün önce`;
            if (diffDays < 365) return `${Math.floor(diffDays / 30)} ay önce`;
            return `${Math.floor(diffDays / 365)} yıl önce`;
        } else {
            if (diffDays === 1) return '1 day ago';
            if (diffDays < 30) return `${diffDays} days ago`;
            if (diffDays < 365) return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;
            return `${Math.floor(diffDays / 365)} year${Math.floor(diffDays / 365) > 1 ? 's' : ''} ago`;
        }
    }

    function setupFilterButtons(repos) {
        const filterButtons = document.querySelectorAll('.filter-btn');
        const otherButton = document.querySelector('.filter-btn[data-filter="other"]');
        const hasOtherProjects = repos.some(repo => {
            if (!repo || repo.fork || isExcludedRepo(repo)) return false;
            const categories = categorizeRepo(repo);
            return categories === 'other' || categories.split(',').includes('other');
        });

        if (otherButton) {
            otherButton.hidden = !hasOtherProjects;
            otherButton.setAttribute('aria-hidden', String(!hasOtherProjects));
            otherButton.setAttribute('aria-checked', hasOtherProjects ? 'false' : 'true');
        }

        filterButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                filterButtons.forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                const filter = this.getAttribute('data-filter');
                displayRepos(repos, filter);
            });
        });
    }
    
    // Blog Posts fonksiyonları
    async function loadBlogPosts() {
        const blogLoading = document.querySelector('.blog-loading');
        const blogError = document.getElementById('blog-error');
        
        // Hide error initially
        if (blogError) blogError.style.display = 'none';
        
        try {
            // Mevcut sayfa dilini belirle - Türkçe ve İngilizce URL'ler
            const isTurkishBlog = window.location.pathname.includes('yazilar') || window.location.pathname.includes('blog-tr');
            const isEnglishBlog = window.location.pathname.includes('posts') || window.location.pathname.includes('blog-en');
            const pageLang = isTurkishBlog ? 'tr' : (isEnglishBlog ? 'en' : 'en');
            
            // URL'den kategori parametrelerini al
            const urlParams = new URLSearchParams(window.location.search);
            const category = urlParams.get('category') || 'all';
            const subcategory = urlParams.get('subcategory') || 'all';
            
            // Retry logic for fetching blog posts
            let retries = 3;
            let delay = 500;
            
            while (retries > 0) {
                try {
                    const response = await fetch('/data/blog-posts.json', { 
                        cache: 'no-store',
                        headers: {
                            'Cache-Control': 'no-cache',
                            'Pragma': 'no-cache'
                        }
                    });
                    
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    const data = await response.json();
                    if (data && data.status === 'ok' && Array.isArray(data.items)) {
                        // ✅ Update URL to clean format for blog pages
                        const currentPath = window.location.pathname;
                        
                        // Check if there's an intended blog URL from 404 redirect
                        const intendedBlogUrl = sessionStorage.getItem('intendedBlogUrl');
                        sessionStorage.removeItem('intendedBlogUrl'); // Clean up
                        
                        const cleanBlogPath = intendedBlogUrl || (pageLang === 'tr' ? '/yazilar' : '/posts');
                        const cleanBlogUrl = `${window.location.origin}${cleanBlogPath}`;
                        
                        console.log('Blog URL Debug:', { currentPath, cleanBlogPath, intendedBlogUrl, pageLang });
                        
                        if (currentPath !== cleanBlogPath) {
                            console.log('Updating URL to clean format:', cleanBlogPath);
                            window.history.replaceState({}, '', cleanBlogPath);
                        }
                        
                        // ✅ Update meta tags for clean URLs
                        updateBlogMetaTags(cleanBlogUrl, pageLang);
                        
                        displayBlogPosts(data.items, pageLang, category, subcategory);
                        setupBlogTabs(data.items, pageLang);
                        setupBlogSearch(data.items, pageLang);
                        return; // Success, exit the function
                    }
                    
                    break; // Invalid data format, don't retry
                } catch (error) {
                    console.error(`Blog fetch attempt ${4 - retries} failed:`, error);
                    retries--;
                    
                    if (retries > 0) {
                        // Wait before retry with exponential backoff
                        await new Promise(resolve => setTimeout(resolve, delay));
                        delay *= 2;
                    }
                }
            }

            // If we get here, all retries failed
            showBlogError();
            
        } catch (error) {
            console.error('Blog posts fetch error:', error);
            showBlogError();
        } finally {
            if (blogLoading) {
                blogLoading.style.display = 'none';
            }
        }
    }
    
    function displayBlogPosts(posts, pageLang = 'en', category = 'all', subcategory = 'all') {
        const blogGrid = document.getElementById('blog-grid');
        if (!blogGrid) return;
        
        // Dil filtrelemesi: lang alanına göre yazıları filtrele
        let filteredPosts = [...posts]
            .sort((left, right) => new Date(right.pubDate || 0) - new Date(left.pubDate || 0))
            .filter(post => {
            // Eğer yazının dili belirtilmişse sadece o dil için göster
            if (post.lang === 'tr') return pageLang === 'tr';
            if (post.lang === 'en') return pageLang === 'en';
            // Dil belirtilmemişse her iki sayfada da göster
            return true;
        });
        
        // Ana kategori filtrelemesi
        if (category !== 'all') {
            filteredPosts = filteredPosts.filter(post => post.category === category);
        }
        
        // Alt kategori filtrelemesi (sadece technical kategorisinde)
        if (category === 'technical' && subcategory !== 'all') {
            filteredPosts = filteredPosts.filter(post => post.subcategory === subcategory);
        }
        
        // Yazı linkini oluştur - Clean URLs for sharing
        function getArticleLink(post) {
            const slug = (post.slug || '').trim();
            if (slug) {
                // Use clean URLs for sharing
                if (pageLang === 'tr') {
                    return `/yazilar/${encodeURIComponent(slug)}`;
                }
                return `/posts/${encodeURIComponent(slug)}`;
            }

            const fallbackBaseUrl = pageLang === 'tr' ? '/yazilar' : '/posts';
            return `${fallbackBaseUrl}/${encodeURIComponent(post.id || post.link || '')}`;
        }
        
        // Kategori etiketini oluştur
        function getCategoryBadge(post) {
            if (post.category === 'technical') {
                const subcatLabel = {
                    'systems': pageLang === 'tr' ? 'Sistemler' : 'Systems',
                    'embedded': pageLang === 'tr' ? 'Gömülü' : 'Embedded',
                    'ai': pageLang === 'tr' ? 'Yapay Zeka' : 'AI'
                };
                return post.subcategory ? `${pageLang === 'tr' ? 'Teknik' : 'Technical'} • ${subcatLabel[post.subcategory] || post.subcategory}` : (pageLang === 'tr' ? 'Teknik' : 'Technical');
            } else if (post.category === 'history') {
                return pageLang === 'tr' ? 'Tarih' : 'History';
            } else if (post.category === 'fiction') {
                return pageLang === 'tr' ? 'Kurgu' : 'Fiction';
            }
            return pageLang === 'tr' ? 'Kategorisiz' : 'Uncategorized';
        }
        
        // Eğer filtrelenmiş yazı yoksa boş durum mesajı göster
        if (filteredPosts.length === 0) {
            const emptyMessages = {
                'tr': {
                    'all': 'Henüz hiç yazı yok.',
                    'technical': 'Bu kategoride henüz teknik yazı yok.',
                    'history': 'Bu kategoride henüz tarih yazısı yok.',
                    'fiction': 'Bu kategoride henüz kurgu yazısı yok.',
                    'systems': 'Bu alt kategoride henüz yazı yok.',
                    'embedded': 'Bu alt kategoride henüz yazı yok.',
                    'autonomous': 'Bu alt kategoride henüz yazı yok.',
                    'ai': 'Bu alt kategoride henüz yazı yok.',
                    'web': 'Bu alt kategoride henüz yazı yok.'
                },
                'en': {
                    'all': 'No posts yet.',
                    'technical': 'No technical posts in this category yet.',
                    'history': 'No history posts in this category yet.',
                    'fiction': 'No fiction posts in this category yet.',
                    'systems': 'No posts in this subcategory yet.',
                    'embedded': 'No posts in this subcategory yet.',
                    'autonomous': 'No posts in this subcategory yet.',
                    'ai': 'No posts in this subcategory yet.',
                    'web': 'No posts in this subcategory yet.'
                }
            };
            
            const messageKey = subcategory !== 'all' ? subcategory : category;
            const message = emptyMessages[pageLang][messageKey] || emptyMessages[pageLang]['all'];
            
            blogGrid.innerHTML = `
                <div class="blog-empty-state">
                    <i class="fas fa-folder-open" aria-hidden="true"></i>
                    <h3>${pageLang === 'tr' ? 'Henüz Yazı Yok' : 'No Posts Yet'}</h3>
                    <p>${message}</p>
                </div>
            `;
            return;
        }
        
        blogGrid.innerHTML = filteredPosts.map(post => {
            const articleUrl = getArticleLink(post);
            const categoryBadge = getCategoryBadge(post);
            return `
            <article class="blog-card" data-category="${post.category || 'uncategorized'}">
                <div class="blog-card-header">
                    <div class="blog-meta">
                        <time datetime="${post.pubDate}" class="blog-date">${formatBlogDate(post.pubDate, pageLang)}</time>
                        <span class="blog-category">${categoryBadge}</span>
                    </div>
                    <h2 class="blog-title">
                        <a href="${articleUrl}">
                            ${post.title}
                        </a>
                    </h2>
                </div>
                <div class="blog-content">
                    <p class="blog-excerpt">${truncateText(stripHtml(post.excerpt || post.description || ''), 150)}</p>
                </div>
                <div class="blog-footer">
                    <a href="${articleUrl}" class="blog-read-more">
                        ${pageLang === 'tr' ? 'Devamını Oku' : 'Read More'} <i class="fas fa-arrow-right" aria-hidden="true"></i>
                    </a>
                    <button class="blog-share" type="button" aria-label="${pageLang === 'tr' ? 'Makale linkini kopyala' : 'Copy article link'}" data-article-url="${encodeURIComponent(articleUrl)}">
                        <i class="fas fa-share-nodes" aria-hidden="true"></i>
                    </button>
                </div>
            </article>
        `;
        }).join('');

        document.querySelectorAll('.blog-share').forEach(btn => {
            btn.addEventListener('click', async () => {
                const articleUrl = decodeURIComponent(btn.getAttribute('data-article-url') || '');
                const normalizedUrl = articleUrl.startsWith('http')
                    ? articleUrl
                    : `${window.location.origin}${articleUrl}`;
                
                try {
                    await navigator.clipboard.writeText(normalizedUrl);
                    btn.classList.add('copied');
                    setTimeout(() => btn.classList.remove('copied'), 1200);
                    showToast(pageLang === 'tr' ? 'Link panoya kopyalandı' : 'Link copied to clipboard');
                } catch (e) {
                    // fallback
                    const tmp = document.createElement('input');
                    tmp.value = normalizedUrl;
                    document.body.appendChild(tmp);
                    tmp.select();
                    document.execCommand('copy');
                    document.body.removeChild(tmp);
                    btn.classList.add('copied');
                    setTimeout(() => btn.classList.remove('copied'), 1200);
                    showToast(pageLang === 'tr' ? 'Link panoya kopyalandı' : 'Link copied to clipboard');
                }
            });
        });
        
        // Blog kartlarını animasyonla göster
        setTimeout(() => {
            document.querySelectorAll('.blog-card').forEach((card, index) => {
                setTimeout(() => {
                    card.classList.add('show');
                }, index * 100);
            });
        }, 100);
    }
    
    function categorizeBlogPost(post) {
        const category = (post.category || '').toLowerCase();
        if (category === 'history' || category === 'fiction' || category === 'technical') {
            return category;
        }
        return 'technical';
    }
    
    function getCategoryLabel(category, locale = 'en') {
        const labels = locale === 'tr'
            ? {
                technical: 'Teknik',
                history: 'Tarih',
                fiction: 'Kurgu'
            }
            : {
                technical: 'Technical',
                history: 'History',
                fiction: 'Fiction'
            };
        return labels[category] || 'General';
    }

    function getSubcategoryLabel(subcategory, locale = 'en') {
        const labels = locale === 'tr'
            ? {
                systems: 'Sistemler',
                embedded: 'Gömülü',
                ai: 'Yapay Zeka'
            }
            : {
                systems: 'Systems',
                embedded: 'Embedded',
                ai: 'AI'
            };
        return labels[subcategory] || subcategory;
    }
    
    function formatBlogDate(dateString, locale = 'en') {
        const date = new Date(dateString);
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return date.toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US', options);
    }

    function stripHtml(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        return tmp.textContent || tmp.innerText || '';
    }

    function sanitizeExternalHtml(html) {
        if (!html) return '';

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        const selectorsToRemove = [
            '.image-link-expand',
            '.pencraft',
            'button.restack-image',
            'button.view-image',
            'script',
            'style',
            'link[rel="stylesheet"]'
        ];

        selectorsToRemove.forEach(sel => {
            doc.querySelectorAll(sel).forEach(node => node.remove());
        });

        // Remove hashtag-only lines (e.g. "#engineering #software") so tags only appear in footer
        doc.querySelectorAll('p, div, span').forEach(node => {
            const text = (node.textContent || '').trim();
            if (!text) return;

            // Only hashtags and whitespace
            const onlyHashtags = /^(#[\p{L}][\p{L}\p{N}_\-]*\s*)+$/u.test(text);
            if (onlyHashtags) node.remove();
        });

        doc.querySelectorAll('a').forEach(a => {
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
        });

        return doc.body ? doc.body.innerHTML : html;
    }

    function stripHtmlPreservingContent(html) {
        let content = sanitizeExternalHtml(html);

        const textarea = document.createElement('textarea');
        textarea.innerHTML = content;
        content = textarea.value;

        content = content.replace(/\\n\\s*\\n/g, '</p><p>');

        if (!content.includes('<p>')) {
            content = '<p>' + content + '</p>';
        }

        return content;
    }

    function truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substr(0, maxLength).replace(/\s+\S*$/, '') + '...';
    }

    function showToast(message) {
        let toast = document.getElementById('toast-notification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast-notification';
            toast.className = 'toast-notification';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => {
            toast.classList.remove('show');
        }, 1800);
    }

    function setupBlogTabs(posts, pageLang) {
        const urlParams = new URLSearchParams(window.location.search);
        const currentCategory = urlParams.get('category') || 'all';
        const currentSubcategory = urlParams.get('subcategory') || 'all';
        
        // Ana tab konteynerini bul veya oluştur
        const mainTabsContainer = document.getElementById('blog-main-tabs');
        const subTabsContainer = document.getElementById('blog-sub-tabs');
        
        if (!mainTabsContainer) return;
        
        // Ana kategoriler - Türkçe ve İngilizce versiyonda aynı
        const mainTabs = ['all', 'technical', 'history', 'fiction'];
        const mainTabLabels = {
            'en': {
                'all': 'All',
                'technical': 'Technical',
                'history': 'History',
                'fiction': 'Fiction'
            },
            'tr': {
                'all': 'Tümü',
                'technical': 'Teknik',
                'history': 'Tarih',
                'fiction': 'Kurgu'
            }
        };
        
        mainTabsContainer.style.display = 'flex';
        mainTabsContainer.innerHTML = mainTabs.map(tab => `
            <button 
                class="tab-btn ${currentCategory === tab ? 'active' : ''}" 
                data-category="${tab}"
                aria-pressed="${currentCategory === tab}"
            >
                ${mainTabLabels[pageLang][tab]}
            </button>
        `).join('');
        
        // Alt tab'ları oluştur (sadece Technical seçiliyse)
        if (subTabsContainer) {
            if (currentCategory === 'technical') {
                const subTabs = ['all', 'systems', 'embedded', 'ai'];
                const subTabLabels = {
                    'en': {
                        'all': 'All',
                        'systems': 'Systems',
                        'embedded': 'Embedded',
                        'ai': 'AI'
                    },
                    'tr': {
                        'all': 'Tümü',
                        'systems': 'Sistemler',
                        'embedded': 'Gömülü',
                        'ai': 'Yapay Zeka'
                    }
                };
                
                subTabsContainer.style.display = 'flex';
                subTabsContainer.innerHTML = subTabs.map(tab => `
                    <button 
                        class="sub-tab-btn ${currentSubcategory === tab ? 'active' : ''}" 
                        data-subcategory="${tab}"
                        aria-pressed="${currentSubcategory === tab}"
                    >
                        ${subTabLabels[pageLang][tab]}
                    </button>
                `).join('');
                
                // Alt tab click handler'ları
                document.querySelectorAll('.sub-tab-btn').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const subcategory = this.getAttribute('data-subcategory');
                        const isTurkishBlog = window.location.pathname.includes('yazilar') || window.location.pathname.includes('blog-tr');
                        const basePath = isTurkishBlog ? '/yazilar' : '/posts';
                        
                        window.location.href = `${basePath}?category=technical&subcategory=${subcategory}`;
                    });
                });
            } else {
                subTabsContainer.style.display = 'none';
            }
        }
        
        // Ana tab click handler'ları
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const category = this.getAttribute('data-category');
                const isTurkishBlog = window.location.pathname.includes('yazilar') || window.location.pathname.includes('blog-tr');
                const basePath = isTurkishBlog ? '/yazilar' : '/posts';
                
                if (category === 'all') {
                    window.location.href = basePath;
                } else {
                    window.location.href = `${basePath}?category=${category}`;
                }
            });
        });
    }
    
    function setupBlogFilters(posts) {
        // Eski filter sistemi - geriye dönük uyumluluk için koru
        const filterButtons = document.querySelectorAll('.filter-btn');
        if (filterButtons.length === 0) return;
        
        filterButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                filterButtons.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-pressed', 'false');
                });
                this.classList.add('active');
                this.setAttribute('aria-pressed', 'true');
                const filter = this.getAttribute('data-filter');
                displayBlogPosts(posts, filter);
            });
        });
    }
    
    function setupBlogSearch(posts, pageLang) {
        const searchInput = document.getElementById('blog-search');
        if (!searchInput) return;
        
        const urlParams = new URLSearchParams(window.location.search);
        const currentCategory = urlParams.get('category') || 'all';
        const currentSubcategory = urlParams.get('subcategory') || 'all';
        
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            const filteredPosts = posts.filter(post => {
                const title = (post.title || '').toLowerCase();
                const description = (post.description || '').toLowerCase();
                return title.includes(searchTerm) || description.includes(searchTerm);
            });
            displayBlogPosts(filteredPosts, pageLang, currentCategory, currentSubcategory);
        });
    }
    
    function updateBlogMetaTags(cleanBlogUrl, pageLang) {
        // Update Open Graph meta tags
        const ogUrl = document.getElementById('og-url');
        const twitterUrl = document.querySelector('meta[property="twitter:url"]');
        const canonicalUrl = document.getElementById('canonical-url');
        
        if (ogUrl) ogUrl.setAttribute('content', cleanBlogUrl);
        if (twitterUrl) twitterUrl.setAttribute('content', cleanBlogUrl);
        if (canonicalUrl) canonicalUrl.setAttribute('href', cleanBlogUrl);
        
        // Update document title if needed
        const blogTitle = pageLang === 'tr' ? 'Blog | Ali Haydar Sucu' : 'Blog | Ali Haydar Sucu';
        document.title = blogTitle;
    }
    
    function showBlogError() {
        const blogError = document.getElementById('blog-error');
        const blogGrid = document.getElementById('blog-grid');
        if (blogError) blogError.style.display = 'block';
        if (blogGrid) blogGrid.innerHTML = '';
    }
    
    // Article fonksiyonları
    async function loadArticle() {
        const articleLoading = document.getElementById('article-loading');
        
        try {
            // URL'den parametreleri al (slug veya id)
            const urlParams = new URLSearchParams(window.location.search);
            
            // Önce meta tag'den slug'ı al (admin server tarafından enjekte edildi)
            const metaSlug = document.querySelector('meta[name="article-slug"]')?.getAttribute('content');
            
            // 404 trick'ten gelen slug'ı kontrol et
            const redirectSlug = sessionStorage.getItem('redirectSlug');
            if (redirectSlug) {
                sessionStorage.removeItem('redirectSlug'); // temizle
            }
            
            // Eğer meta tag yoksa, URL'den al (fallback)
            const pathSegments = window.location.pathname.split('/').filter(Boolean);
            const pathSlug = (pathSegments.length >= 2 && (pathSegments[0] === 'posts' || pathSegments[0] === 'yazilar'))
                ? decodeURIComponent(pathSegments[1])
                : '';
            
            const articleSlug = metaSlug || redirectSlug || pathSlug || urlParams.get('slug');
            const articleLink = urlParams.get('id');
            
            if (!articleSlug && !articleLink) {
                showArticleError();
                return;
            }
            
            // Blog posts JSON'den makaleyi bul - with retry logic
            let retries = 3;
            let delay = 500;
            let data;
            
            while (retries > 0) {
                try {
                    const response = await fetch('/data/blog-posts.json', { 
                        cache: 'no-store',
                        headers: {
                            'Cache-Control': 'no-cache',
                            'Pragma': 'no-cache'
                        }
                    });
                    
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    data = await response.json();
                    if (data && data.status === 'ok' && Array.isArray(data.items)) {
                        break; // Success, exit retry loop
                    }
                    
                    break; // Invalid data format, don't retry
                } catch (error) {
                    console.error(`Article data fetch attempt ${4 - retries} failed:`, error);
                    retries--;
                    
                    if (retries > 0) {
                        // Wait before retry with exponential backoff
                        await new Promise(resolve => setTimeout(resolve, delay));
                        delay *= 2;
                    } else {
                        throw error; // Re-throw the last error
                    }
                }
            }
            
            if (data.status !== 'ok' || !data.items) {
                showArticleError();
                return;
            }
            
            // Makaleyi bul (slug veya link'e göre)
            let article;
            if (articleSlug) {
                article = data.items.find(post => post.slug === decodeURIComponent(articleSlug));
            } else if (articleLink) {
                const decoded = decodeURIComponent(articleLink);
                article = data.items.find(post => post.id === decoded || post.link === decoded);
            }
            
            if (!article) {
                showArticleError();
                return;
            }
            
            // Makale içeriğini göster
            await displayArticle(article);
            
        } catch (error) {
            console.error('Article load error:', error);
            showArticleError();
        } finally {
            if (articleLoading) {
                articleLoading.style.display = 'none';
            }
        }
    }
    
    async function displayArticle(article) {
        const articleContent = document.getElementById('article-content');
        if (!articleContent) return;

        const articleLocale = article.lang === 'tr' ? 'tr' : 'en';
        const labels = getArticleUiLabels(articleLocale);
        const isTurkish = articleLocale === 'tr';
        const articleUrlPath = isTurkish
            ? `/article-tr.html?slug=${encodeURIComponent(article.slug)}`
            : `/article-en.html?slug=${encodeURIComponent(article.slug)}`;
        const articleUrl = `${window.location.origin}${articleUrlPath}`;

        // ✅ Clean URL for browser address bar
        const cleanPath = isTurkish
            ? `/yazilar/${article.slug}`
            : `/posts/${article.slug}`;
        window.history.replaceState({}, '', cleanPath);
        
        // ✅ Clean URL for sharing and meta tags
        const shareUrl = `${window.location.origin}${cleanPath}`;

        document.documentElement.lang = articleLocale;

        let articleHtml = '';
        if (article.contentPath) {
            try {
                const contentResponse = await fetch(article.contentPath, { cache: 'no-store' });
                if (contentResponse.ok) {
                    articleHtml = await contentResponse.text();
                }
            } catch (error) {
                console.error('Article content load error:', error);
            }
        }
        if (!articleHtml) {
            articleHtml = article.description || '';
        }

        const articleLoading = document.getElementById('article-loading');
        const articleLoadingText = articleLoading?.querySelector('span');
        if (articleLoadingText) {
            articleLoadingText.textContent = labels.loadingArticle;
        }
        
        // Meta bilgileri güncelle
        document.title = `${article.title} | Ali Haydar Sucu`;
        
        // Open Graph meta tags'ini güncelle
        const ogUrl = document.getElementById('og-url');
        const ogTitle = document.getElementById('og-title');
        const ogDescription = document.getElementById('og-description');
        const canonicalUrl = document.getElementById('canonical-url');
        
        if (ogUrl) ogUrl.setAttribute('content', shareUrl);
        if (ogTitle) ogTitle.setAttribute('content', `${article.title} | Ali Haydar Sucu`);
        if (ogDescription) ogDescription.setAttribute('content', truncateText(stripHtml(article.excerpt || article.description || ''), 160));
        if (canonicalUrl) canonicalUrl.setAttribute('href', shareUrl);
        
        // Makale içeriğini oluştur
        const articleDate = document.getElementById('article-date');
        const articleTitle = document.getElementById('article-title');
        const articleBody = document.getElementById('article-body');
        const articleCategory = document.getElementById('article-category');
        const articleTags = document.getElementById('article-tags');
        const articleLink = document.getElementById('article-link');
        const backToBlog = document.getElementById('back-to-blog');
        const articleCtaTitle = document.querySelector('.article-cta-title');
        const articleCtaText = document.querySelector('.article-cta-text');
        const articleShareLabel = document.querySelector('.article-share > span');
        const shareCopy = document.getElementById('share-copy');
        const shareTwitter = document.getElementById('share-twitter');
        const shareLinkedin = document.getElementById('share-linkedin');
        
        if (articleDate) {
            articleDate.textContent = formatBlogDate(article.pubDate, articleLocale);
            articleDate.setAttribute('datetime', article.pubDate);
        }
        
        if (articleTitle) articleTitle.textContent = article.title;
        
        if (articleBody) {
            const cleanContent = stripHtmlPreservingContent(articleHtml);
            articleBody.innerHTML = cleanContent;
        }
        
        if (articleCategory) {
            const category = categorizeBlogPost(article);
            articleCategory.textContent = getCategoryLabel(category, articleLocale);
            articleCategory.className = `article-category category-${category}`;
        }
        
        if (articleTags) {
            const tags = [];
            const category = categorizeBlogPost(article);
            tags.push(`<span class="article-tag">${getCategoryLabel(category, articleLocale)}</span>`);
            if (article.subcategory) tags.push(`<span class="article-tag">${getSubcategoryLabel(article.subcategory, articleLocale)}</span>`);
            articleTags.innerHTML = tags;
        }
        
        if (articleLink) {
            articleLink.classList.add('article-share-cta');
            articleLink.setAttribute('aria-label', labels.permalinkButton);
            articleLink.innerHTML = `<i class="fas fa-share-nodes" aria-hidden="true"></i>${labels.permalinkButton}`;
            
            // Add click handler to copy URL to clipboard
            articleLink.onclick = async () => {
                const copyWithFallback = async () => {
                    try {
                        await navigator.clipboard.writeText(shareUrl);
                    } catch {
                        const tmp = document.createElement('input');
                        tmp.value = shareUrl;
                        document.body.appendChild(tmp);
                        tmp.select();
                        document.execCommand('copy');
                        document.body.removeChild(tmp);
                    }

                    articleLink.innerHTML = `<i class="fas fa-check" aria-hidden="true"></i> ${articleLocale === 'tr' ? 'Kopyalandı!' : 'Copied!'}`;
                    setTimeout(() => {
                        articleLink.innerHTML = `<i class="fas fa-share-nodes" aria-hidden="true"></i>${labels.permalinkButton}`;
                    }, 2000);
                    showToast(labels.copySuccess);
                };

                copyWithFallback();
            };
        }
        
        if (backToBlog) {
            backToBlog.innerHTML = `<i class="fas fa-arrow-left" aria-hidden="true"></i>${labels.backToBlog}`;
            backToBlog.onclick = () => {
                window.location.href = isTurkish ? '/blog-tr.html' : '/blog-en.html';
            };
        }

        if (articleCtaTitle) articleCtaTitle.textContent = labels.ctaTitle;
        if (articleCtaText) articleCtaText.textContent = labels.ctaText;
        if (articleShareLabel) articleShareLabel.textContent = labels.shareLabel;
        if (shareCopy) shareCopy.setAttribute('aria-label', labels.copyLink);
        if (shareTwitter) shareTwitter.setAttribute('aria-label', labels.shareOnX);
        if (shareLinkedin) shareLinkedin.setAttribute('aria-label', labels.shareOnLinkedIn);
        
        // Share butonlarını ayarla
        setupShareButtons(article, shareUrl, articleLocale);
        
        // Makaleyi göster
        articleContent.style.display = 'block';
        articleContent.classList.add('show');
    }
    
    function showArticleError() {
        const articleError = document.getElementById('article-error');
        const articleContent = document.getElementById('article-content');
        const isTurkish = document.documentElement.lang === 'tr' || window.location.pathname.includes('/yazilar');
        const errorTitle = articleError?.querySelector('h3');
        const errorText = articleError?.querySelector('p');

        if (errorTitle) {
            errorTitle.textContent = isTurkish ? 'Makale bulunamadı' : 'Article not found';
        }

        if (errorText) {
            errorText.innerHTML = isTurkish
                ? 'İstenen makale yüklenemedi. Lütfen <a href="/blog-tr.html">blog\'a dönün</a> ve tekrar deneyin.'
                : 'The requested article could not be loaded. Please <a href="/blog-en.html">return to the blog</a> and try again.';
        }

        if (articleError) articleError.style.display = 'block';
        if (articleContent) articleContent.style.display = 'none';
    }
    
    function setupShareButtons(article, articleUrl, locale = 'en') {
        const shareTwitter = document.getElementById('share-twitter');
        const shareLinkedin = document.getElementById('share-linkedin');
        const shareCopy = document.getElementById('share-copy');
        const labels = getArticleUiLabels(locale);
        
        const shareUrl = articleUrl;
        const shareTitle = article.title;
        
        if (shareTwitter) {
            shareTwitter.onclick = () => {
                const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`;
                window.open(twitterUrl, '_blank', 'noopener,noreferrer');
            };
        }
        
        if (shareLinkedin) {
            shareLinkedin.onclick = () => {
                const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareTitle)}`;
                window.open(linkedinUrl, '_blank', 'noopener,noreferrer');
            };
        }
        
        if (shareCopy) {
            shareCopy.onclick = () => {
                const copyWithFallback = async () => {
                    try {
                        await navigator.clipboard.writeText(shareUrl);
                    } catch {
                        const tmp = document.createElement('input');
                        tmp.value = shareUrl;
                        document.body.appendChild(tmp);
                        tmp.select();
                        document.execCommand('copy');
                        document.body.removeChild(tmp);
                    }

                    shareCopy.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i>';
                    setTimeout(() => {
                        shareCopy.innerHTML = '<i class="fas fa-link" aria-hidden="true"></i>';
                    }, 2000);
                    showToast(labels.copySuccess);
                };

                copyWithFallback();
            };
        }
    }

    function getArticleUiLabels(locale) {
        if (locale === 'tr') {
            return {
                loadingArticle: 'Makale yükleniyor...',
                backToBlog: 'Blog’a Dön',
                permalinkButton: 'Bu Yazıyı Paylaş',
                ctaTitle: 'Bu yazıyı sevdiklerinizle paylaşabilirsiniz.',
                ctaText: 'Bu yazıyı sevdiklerinizle paylaşabilirsiniz.',
                shareLabel: 'Bu yazıyı paylaşın:',
                copyLink: 'Bağlantıyı kopyala',
                copySuccess: 'Bağlantı panoya kopyalandı',
                shareOnX: 'X’te paylaş',
                shareOnLinkedIn: 'LinkedIn’de paylaş'
            };
        }

        return {
            loadingArticle: 'Loading article...',
            backToBlog: 'Back to Blog',
            permalinkButton: 'Share This Article',
            ctaTitle: 'You can share this article with your friends.',
            ctaText: 'You can share this article with your friends.',
            shareLabel: 'Share this article:',
            copyLink: 'Copy link',
            copySuccess: 'Link copied to clipboard',
            shareOnX: 'Share on X',
            shareOnLinkedIn: 'Share on LinkedIn'
        };
    }

    async function checkBlogVisibility() {
        try {
            const response = await fetch('/data/blog-posts.json', { cache: 'no-store' });
            if (!response.ok) return;
            const data = await response.json();
            
            if (data && data.status === 'ok' && Array.isArray(data.items)) {
                // Determine current language
                const isTurkish = document.documentElement.lang === 'tr' || window.location.pathname.startsWith('/tr') || window.location.pathname.includes('/projeler') || window.location.pathname.includes('/deneyim') || window.location.pathname.includes('yazilar');
                const currentLang = isTurkish ? 'tr' : 'en';
                
                // Check if there are posts for the current language
                const hasPosts = data.items.some(post => !post.lang || post.lang === currentLang);
                
                if (!hasPosts) {
                    // Hide blog links in navbar
                    const blogLinks = document.querySelectorAll('a[href="/posts"], a[href="/yazilar"], .explore-card[href="/posts"], .explore-card[href="/yazilar"]');
                    blogLinks.forEach(link => {
                        // Check if it's inside mobile nav listitem div
                        if (link.parentElement && link.parentElement.getAttribute('role') === 'listitem' && link.parentElement.parentElement && link.parentElement.parentElement.classList.contains('mobile-nav-links')) {
                            link.parentElement.style.display = 'none';
                        } else {
                            link.style.display = 'none';
                        }
                    });
                    
                    // Add class to explore-grid to adjust layout for centered photos
                    const exploreGrid = document.querySelector('.explore-grid');
                    if (exploreGrid) {
                        exploreGrid.classList.add('no-blog');
                    }
                }
            }
        } catch (error) {
            console.error('Error checking blog visibility:', error);
        }
    }
});
