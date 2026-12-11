(() => {
    const dateNode = document.getElementById('hhDate');
    const timeNode = document.getElementById('hhTime');
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const tick = () => {
        const now = new Date();
        const hours = now.getHours();
        const minutes = String(now.getMinutes()).padStart(2, '0');
        if (dateNode) dateNode.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
        if (timeNode) timeNode.textContent = `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'am' : 'pm'}`;
    };
    tick();
    setInterval(tick, 20000);

    const sidebar = document.getElementById('sidebar');
    const scrim = document.getElementById('sidebarScrim');
    if (scrim && sidebar) scrim.addEventListener('click', () => sidebar.classList.remove('sidebar-open'));

    document.querySelectorAll('[data-submenu]').forEach(button => {
        const menu = document.getElementById(button.getAttribute('data-submenu'));
        if (!menu) return;
        button.addEventListener('click', () => {
            const open = button.getAttribute('aria-expanded') !== 'true';
            button.setAttribute('aria-expanded', String(open));
            menu.hidden = !open;
        });
    });

    const profileButton = document.getElementById('hhProfileButton');
    const profileMenu = document.getElementById('hhProfileMenu');
    if (profileButton && profileMenu) {
        const setOpen = open => {
            profileMenu.hidden = !open;
            profileButton.setAttribute('aria-expanded', String(open));
        };
        profileButton.addEventListener('click', event => {
            event.stopPropagation();
            setOpen(profileMenu.hidden);
        });
        document.addEventListener('click', event => {
            if (!profileMenu.hidden && !profileMenu.contains(event.target)) setOpen(false);
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !profileMenu.hidden) {
                setOpen(false);
                profileButton.focus();
            }
        });
    }
})();
