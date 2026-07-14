/* Script - Premium Romantic Multi-Page Website */

document.addEventListener('DOMContentLoaded', () => {
    // 1. DOM Elements Queries
    const loader = document.getElementById('loader');
    const typewriterText = document.getElementById('typewriter-text');
    const heartPulse = document.querySelector('.heart-pulse-icon');
    const mainContent = document.getElementById('main-content');
    
    const partnerNameDisplay = document.getElementById('partner-name');
    const editNameBtn = document.getElementById('edit-name-btn');
    const nameModal = document.getElementById('name-modal');
    const nameInput = document.getElementById('name-input');
    const modalCancel = document.getElementById('modal-cancel');
    const modalSave = document.getElementById('modal-save');
    
    const envelope = document.getElementById('envelope');
    const letterDate = document.getElementById('current-date');
    
    const revealBtn = document.getElementById('reveal-btn');
    const secretMessage = document.getElementById('secret-message');
    
    const musicToggle = document.getElementById('music-toggle');
    const bgMusic = document.getElementById('bg-music');
    const musicText = document.querySelector('.music-text');
    
    const shareBtn = document.getElementById('share-btn');
    const toast = document.getElementById('toast');

    // 2. Page Loader Overlay (Only runs on pages that have it - index.html)
    if (loader && typewriterText) {
        const loadPhrases = "Someone made this just for you...";
        let textIdx = 0;

        function typeWriter() {
            if (textIdx < loadPhrases.length) {
                typewriterText.textContent += loadPhrases.charAt(textIdx);
                typewriterText.style.maxWidth = "100%";
                textIdx++;
                setTimeout(typeWriter, Math.random() * 80 + 70);
            } else {
                setTimeout(() => {
                    typewriterText.style.borderRight = "none";
                    if (heartPulse) heartPulse.classList.add('pulse');
                    
                    setTimeout(() => {
                        loader.classList.add('fade-out');
                        if (mainContent) mainContent.classList.remove('hidden');
                        
                        setTimeout(() => {
                            const heroCard = document.querySelector('.hero-card');
                            if (heroCard) heroCard.classList.add('active');
                            initParticles();
                        }, 200);
                    }, 1500);
                }, 500);
            }
        }
        typeWriter();
    } else {
        // For other pages, immediately reveal content and start background canvas particles
        if (mainContent) mainContent.classList.remove('hidden');
        setTimeout(() => {
            initParticles();
        }, 100);
    }

    // Set current date inside letter (only index.html)
    if (letterDate) {
        const today = new Date();
        const dateOptions = { year: 'numeric', month: 'long', day: 'numeric' };
        letterDate.textContent = today.toLocaleDateString('en-US', dateOptions);
    }

    // 3. Personalization & URL Query Management (Global utility)
    function getPersonalizedName() {
        const urlParams = new URLSearchParams(window.location.search);
        const nameParam = urlParams.get('name');
        
        if (nameParam) {
            const cleanName = nameParam.replace(/[<>]/g, "").trim();
            if (cleanName) {
                localStorage.setItem('romanticName', cleanName);
                return cleanName;
            }
        }
        
        const storedName = localStorage.getItem('romanticName');
        if (storedName) {
            return storedName;
        }
        
        return "My Love";
    }

    function applyPersonalizedName(name) {
        if (partnerNameDisplay) partnerNameDisplay.textContent = name;
        if (nameInput) nameInput.value = name === "My Love" ? "" : name;
    }

    // Apply name initially
    const currentName = getPersonalizedName();
    applyPersonalizedName(currentName);

    // Apply customized name to navbar links so navigation retains the parameter!
    function syncNavLinks() {
        const name = getPersonalizedName();
        if (name && name !== "My Love") {
            const navLinks = document.querySelectorAll('.floating-nav a, .nav-links-grid a');
            navLinks.forEach(link => {
                const url = new URL(link.href, window.location.origin);
                url.searchParams.set('name', name);
                link.href = url.pathname + url.search;
            });
        }
    }
    syncNavLinks();

    // Modal Events (Only runs on pages that have it - index.html)
    if (editNameBtn && nameModal) {
        editNameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            nameModal.classList.add('show');
            if (nameInput) nameInput.focus();
        });

        if (modalCancel) {
            modalCancel.addEventListener('click', () => {
                nameModal.classList.remove('show');
            });
        }

        nameModal.addEventListener('click', (e) => {
            if (e.target === nameModal) {
                nameModal.classList.remove('show');
            }
        });

        if (modalSave && nameInput) {
            modalSave.addEventListener('click', () => {
                let enteredName = nameInput.value.replace(/[<>]/g, "").trim();
                if (!enteredName) {
                    enteredName = "My Love";
                }
                
                localStorage.setItem('romanticName', enteredName);
                applyPersonalizedName(enteredName);
                
                // Update URL parameter
                const newUrl = new URL(window.location.href);
                newUrl.searchParams.set('name', enteredName);
                window.history.replaceState({ path: newUrl.href }, '', newUrl.href);
                
                // Sync parameters on other navigation links
                syncNavLinks();
                
                nameModal.classList.remove('show');
                showToast("Site updated & URL generated successfully! 💖");
            });
        }
    }

    // 4. Envelope Interactive Click (Only index.html)
    if (envelope) {
        envelope.addEventListener('click', () => {
            envelope.classList.toggle('open');
        });
    }

    // 5. Audio Player Sync Across Pages
    let isMusicPlaying = false;

    if (bgMusic && musicToggle) {
        // Check if session storage states indicates music should be playing
        if (sessionStorage.getItem('musicPlaying') === 'true') {
            // Attempt autoplay
            bgMusic.play().then(() => {
                musicToggle.classList.add('playing');
                if (musicText) musicText.textContent = "Pause Music ⏸";
                isMusicPlaying = true;
            }).catch(err => {
                console.log("Autoplay blocked by browser. Waiting for user interaction.");
                sessionStorage.setItem('musicPlaying', 'false');
            });
        }

        musicToggle.addEventListener('click', () => {
            toggleMusic();
        });

        function toggleMusic() {
            if (isMusicPlaying) {
                bgMusic.pause();
                musicToggle.classList.remove('playing');
                if (musicText) musicText.textContent = "Play Music ♫";
                isMusicPlaying = false;
                sessionStorage.setItem('musicPlaying', 'false');
            } else {
                bgMusic.play().then(() => {
                    musicToggle.classList.add('playing');
                    if (musicText) musicText.textContent = "Pause Music ⏸";
                    isMusicPlaying = true;
                    sessionStorage.setItem('musicPlaying', 'true');
                }).catch(err => {
                    console.log("Audio play blocked by browser policies:", err);
                    showToast("Click again or allow audio in browser to play! ♫");
                });
            }
        }
    }

    // 6. Intersection Observer for Scroll Animations
    const observerOptions = {
        root: null,
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const scrollObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const revealElements = document.querySelectorAll('.scroll-reveal');
    revealElements.forEach(el => scrollObserver.observe(el));

    // 7. Confetti & Reveal Secret Message (Only fun.html)
    if (revealBtn && secretMessage) {
        revealBtn.addEventListener('click', () => {
            secretMessage.classList.remove('hidden');
            setTimeout(() => {
                secretMessage.classList.add('show');
                secretMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 50);

            startConfetti();
            
            revealBtn.classList.remove('pulse-animation');
            setTimeout(() => {
                revealBtn.classList.add('pulse-animation');
            }, 100);
        });
    }

    // 8. Compliment Generator (Only memories.html)
    const complimentBtn = document.getElementById('compliment-btn');
    const complimentText = document.getElementById('compliment-text');
    if (complimentBtn && complimentText) {
        const compliments = [
            "You make my heart skip a beat every single time you smile. ❤️",
            "Your laugh is my absolute favorite song in the whole world. 🎵",
            "You are my peaceful harbor in a world full of storm and noise. ⚓",
            "Just a single text message from you instantly fixes my worst days. 📱",
            "Your kindness makes me believe in the absolute beauty of this life. 🌸",
            "If I had to list my favorite things in the universe, you'd be first, second, and third. ✨",
            "You inspire me to grow, learn, and be the best version of myself. 🌟",
            "Every single little memory with you is a treasure I hold forever. 💎",
            "Your warm hugs make all the chaos of life disappear in a heartbeat. 🤗",
            "You have this amazing way of bringing out the absolute best in me. ☀️",
            "I love you for your beautiful mind and your golden, glowing soul. 💖",
            "Holding your hand is my absolute favorite place to be. 🪐",
            "You make the simplest days feel like extraordinary fairy tales. 🎒",
            "The world is so much brighter and warmer just because you are in it. 🌍"
        ];
        let lastComplimentIdx = -1;

        complimentBtn.addEventListener('click', () => {
            complimentText.classList.add('fade-out');
            complimentText.classList.remove('fade-in');
            
            setTimeout(() => {
                let nextIdx;
                do {
                    nextIdx = Math.floor(Math.random() * compliments.length);
                } while (nextIdx === lastComplimentIdx);
                
                lastComplimentIdx = nextIdx;
                complimentText.textContent = compliments[nextIdx];
                
                complimentText.classList.remove('fade-out');
                complimentText.classList.add('fade-in');
            }, 400);
        });
    }

    // 9. Love Coupons Flip (Only fun.html)
    const couponCards = document.querySelectorAll('.coupon-card');
    if (couponCards.length > 0) {
        couponCards.forEach(card => {
            card.addEventListener('click', () => {
                card.classList.toggle('flipped');
            });
        });
    }

    // 10. Romantic Scratch Card Canvas (Only fun.html)
    const scratchCanvas = document.getElementById('scratch-canvas');
    if (scratchCanvas) {
        const sCtx = scratchCanvas.getContext('2d');
        let isScratching = false;

        function initScratchCanvas() {
            const rect = scratchCanvas.getBoundingClientRect();
            scratchCanvas.width = rect.width;
            scratchCanvas.height = rect.height;

            const grad = sCtx.createLinearGradient(0, 0, scratchCanvas.width, scratchCanvas.height);
            grad.addColorStop(0, '#d1c4e9');
            grad.addColorStop(0.5, '#f8bbd0');
            grad.addColorStop(1, '#bbdefb');
            sCtx.fillStyle = grad;
            sCtx.fillRect(0, 0, scratchCanvas.width, scratchCanvas.height);

            sCtx.fillStyle = 'rgba(71, 18, 79, 0.08)';
            for (let i = 0; i < 15; i++) {
                sCtx.font = '20px Arial';
                sCtx.fillText('❤️', Math.random() * scratchCanvas.width, Math.random() * scratchCanvas.height);
                sCtx.fillText('✨', Math.random() * scratchCanvas.width, Math.random() * scratchCanvas.height);
            }

            sCtx.fillStyle = '#47124f';
            sCtx.font = 'bold 18px "Poppins", sans-serif';
            sCtx.textAlign = 'center';
            sCtx.textBaseline = 'middle';
            sCtx.shadowColor = 'rgba(255, 255, 255, 0.4)';
            sCtx.shadowBlur = 3;
            sCtx.fillText('SCRATCH WITH LOVE ❤️', scratchCanvas.width / 2, scratchCanvas.height / 2);
            
            sCtx.shadowBlur = 0;
            sCtx.shadowColor = 'transparent';
        }

        setTimeout(initScratchCanvas, 1000);
        
        window.addEventListener('resize', () => {
            if (!scratchCanvas.classList.contains('fade-out-canvas')) {
                initScratchCanvas();
            }
        });

        function scratch(x, y) {
            sCtx.globalCompositeOperation = 'destination-out';
            sCtx.beginPath();
            sCtx.arc(x, y, 22, 0, Math.PI * 2);
            sCtx.fill();
        }

        function checkScratchPercentage() {
            const imgData = sCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height);
            const pixels = imgData.data;
            let clearedCount = 0;
            const totalSample = pixels.length / 4;

            for (let i = 0; i < pixels.length; i += 64) {
                if (pixels[i + 3] === 0) {
                    clearedCount++;
                }
            }

            const sampleClearedRatio = clearedCount / (totalSample / 16);
            if (sampleClearedRatio > 0.55) {
                scratchCanvas.classList.add('fade-out-canvas');
                setTimeout(() => {
                    scratchCanvas.style.display = 'none';
                }, 600);
                showToast("Congratulations! You revealed your prize! 🎁💖");
            }
        }

        scratchCanvas.addEventListener('mousedown', (e) => {
            isScratching = true;
            const rect = scratchCanvas.getBoundingClientRect();
            scratch(e.clientX - rect.left, e.clientY - rect.top);
        });

        window.addEventListener('mousemove', (e) => {
            if (!isScratching) return;
            const rect = scratchCanvas.getBoundingClientRect();
            scratch(e.clientX - rect.left, e.clientY - rect.top);
        });

        window.addEventListener('mouseup', () => {
            if (isScratching) {
                isScratching = false;
                checkScratchPercentage();
            }
        });

        scratchCanvas.addEventListener('touchstart', (e) => {
            isScratching = true;
            const rect = scratchCanvas.getBoundingClientRect();
            const touch = e.touches[0];
            scratch(touch.clientX - rect.left, touch.clientY - rect.top);
            e.preventDefault();
        }, { passive: false });

        scratchCanvas.addEventListener('touchmove', (e) => {
            if (!isScratching) return;
            const rect = scratchCanvas.getBoundingClientRect();
            const touch = e.touches[0];
            scratch(touch.clientX - rect.left, touch.clientY - rect.top);
            e.preventDefault();
        }, { passive: false });

        scratchCanvas.addEventListener('touchend', () => {
            if (isScratching) {
                isScratching = false;
                checkScratchPercentage();
            }
        });
    }

    // 11. Clipboard Share Functionality (Global utility)
    if (shareBtn) {
        shareBtn.addEventListener('click', () => {
            const shareUrl = window.location.href;
            navigator.clipboard.writeText(shareUrl).then(() => {
                showToast("Copied your secret link! Send it to your partner. 💖");
            }).catch(err => {
                console.error("Failed to copy URL:", err);
                const dummy = document.createElement('input');
                document.body.appendChild(dummy);
                dummy.value = shareUrl;
                dummy.select();
                document.execCommand('copy');
                document.body.removeChild(dummy);
                showToast("Secret URL copied to clipboard! 💖");
            });
        });
    }

    function showToast(message) {
        if (toast) {
            toast.textContent = message;
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3500);
        }
    }

    // 12. Floating Background Stars and Hearts Particle Canvas (Global loop)
    const canvas = document.getElementById('particle-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let particles = [];
        let confettiParticles = [];
        let animationId = null;
        let windowWidth = window.innerWidth;
        let windowHeight = window.innerHeight;

        function resizeCanvas() {
            windowWidth = window.innerWidth;
            windowHeight = window.innerHeight;
            canvas.width = windowWidth;
            canvas.height = windowHeight;
        }

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        class FloatingHeart {
            constructor() {
                this.reset();
                this.y = Math.random() * windowHeight;
            }

            reset() {
                this.size = Math.random() * 12 + 8;
                this.x = Math.random() * windowWidth;
                this.y = windowHeight + this.size + Math.random() * 50;
                this.speedY = Math.random() * 0.8 + 0.3;
                this.swingSpeed = Math.random() * 0.02 + 0.005;
                this.swingRange = Math.random() * 15 + 10;
                this.angle = Math.random() * Math.PI * 2;
                this.opacity = Math.random() * 0.4 + 0.15;
                this.color = Math.random() > 0.5 ? '#ff4d80' : '#c77dff';
            }

            update() {
                this.y -= this.speedY;
                this.angle += this.swingSpeed;
                this.currentX = this.x + Math.sin(this.angle) * this.swingRange;

                if (this.y < -this.size) {
                    this.reset();
                }
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.opacity;
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 10;
                ctx.shadowColor = this.color;
                
                ctx.beginPath();
                const topY = this.y - this.size / 2;
                ctx.moveTo(this.currentX, this.y);
                ctx.bezierCurveTo(
                    this.currentX - this.size / 2, topY,
                    this.currentX - this.size, topY + this.size / 3,
                    this.currentX, this.y + this.size
                );
                ctx.bezierCurveTo(
                    this.currentX + this.size, topY + this.size / 3,
                    this.currentX + this.size / 2, topY,
                    this.currentX, this.y
                );
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        }

        class Sparkle {
            constructor() {
                this.reset();
                this.y = Math.random() * windowHeight;
            }

            reset() {
                this.x = Math.random() * windowWidth;
                this.y = Math.random() * windowHeight;
                this.size = Math.random() * 2 + 1;
                this.speed = Math.random() * 0.2 + 0.05;
                this.opacity = Math.random() * 0.5 + 0.2;
                this.twinkleSpeed = Math.random() * 0.05 + 0.01;
                this.twinkleDirection = 1;
            }

            update() {
                this.y -= this.speed;
                this.opacity += this.twinkleSpeed * this.twinkleDirection;
                if (this.opacity >= 0.8) {
                    this.twinkleDirection = -1;
                } else if (this.opacity <= 0.1) {
                    this.twinkleDirection = 1;
                }

                if (this.y < 0) {
                    this.y = windowHeight;
                    this.x = Math.random() * windowWidth;
                }
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.opacity;
                ctx.fillStyle = '#ffffff';
                ctx.shadowBlur = 6;
                ctx.shadowColor = '#ffffff';
                
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        class Confetti {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.size = Math.random() * 8 + 6;
                const angle = Math.random() * Math.PI * 2;
                const velocity = Math.random() * 12 + 6;
                
                this.vx = Math.cos(angle) * velocity;
                this.vy = Math.sin(angle) * velocity - Math.random() * 4;
                this.gravity = 0.25;
                this.drag = 0.96;
                this.opacity = 1;
                this.fadeSpeed = Math.random() * 0.015 + 0.01;
                this.rotation = Math.random() * 360;
                this.rotationSpeed = Math.random() * 10 - 5;
                
                const colors = ['#ff4d80', '#ff758f', '#c77dff', '#9d4edd', '#00b4d8', '#ffb703', '#ffffff'];
                this.color = colors[Math.floor(Math.random() * colors.length)];
                this.shape = Math.random() > 0.4 ? 'circle' : 'rect';
            }

            update() {
                this.vy += this.gravity;
                this.vx *= this.drag;
                this.vy *= this.drag;
                this.x += this.vx;
                this.y += this.vy;
                this.rotation += this.rotationSpeed;
                this.opacity -= this.fadeSpeed;
            }

            draw() {
                if (this.opacity <= 0) return;
                
                ctx.save();
                ctx.globalAlpha = this.opacity;
                ctx.translate(this.x, this.y);
                ctx.rotate((this.rotation * Math.PI) / 180);
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 5;
                ctx.shadowColor = this.color;
                
                ctx.beginPath();
                if (this.shape === 'circle') {
                    ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
                } else {
                    ctx.rect(-this.size / 2, -this.size / 2, this.size, this.size);
                }
                ctx.fill();
                ctx.restore();
            }
        }

        function initParticles() {
            const heartCount = Math.floor(windowWidth / 40);
            const sparkleCount = Math.floor(windowWidth / 20);

            particles = [];
            for (let i = 0; i < heartCount; i++) {
                particles.push(new FloatingHeart());
            }
            for (let i = 0; i < sparkleCount; i++) {
                particles.push(new Sparkle());
            }

            if (animationId) cancelAnimationFrame(animationId);
            tick();
        }

        function tick() {
            ctx.clearRect(0, 0, windowWidth, windowHeight);

            particles.forEach(p => {
                p.update();
                p.draw();
            });

            confettiParticles.forEach((c, idx) => {
                c.update();
                c.draw();
                if (c.opacity <= 0) {
                    confettiParticles.splice(idx, 1);
                }
            });

            animationId = requestAnimationFrame(tick);
        }

        function startConfetti() {
            if (!revealBtn) return;
            const rect = revealBtn.getBoundingClientRect();
            const startX = rect.left + rect.width / 2;
            
            for (let i = 0; i < 150; i++) {
                const canvasY = rect.top + rect.height / 2;
                confettiParticles.push(new Confetti(startX, canvasY));
            }
        }
    }
});
