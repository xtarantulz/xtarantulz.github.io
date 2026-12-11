(function () {
    const LANG_BY_FILE = {
        'ua.html': 'uk',
        'ru.html': 'ru',
        'en.html': 'en'
    };

    const fileName = window.location.pathname.split('/').pop() || 'ua.html';
    const lang = LANG_BY_FILE[fileName] || 'uk';
    const blocksBase = new URL(`../blocks/${lang}/`, window.location.href);

    try {
        localStorage.setItem('resumeLang', lang);
    } catch (error) {
        // ignore storage errors
    }

    async function fetchBlock(name) {
        const response = await fetch(new URL(name, blocksBase), { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Failed to load ${name}: HTTP ${response.status}`);
        }
        return response.text();
    }

    function parseHtml(html) {
        return new DOMParser().parseFromString(html, 'text/html');
    }

    function createSection(title) {
        const section = document.createElement('div');
        section.className = 'section';

        const heading = document.createElement('h3');
        heading.className = 'section-title';
        heading.textContent = title;
        section.appendChild(heading);

        return section;
    }

    function sectionTitleFrom(doc, fallback) {
        const title = (doc.querySelector('h2')?.textContent || fallback).trim();
        return title.toLocaleUpperCase(lang === 'en' ? 'en' : lang === 'ru' ? 'ru' : 'uk');
    }

    function renderAbout(html) {
        const doc = parseHtml(html);
        const section = createSection(sectionTitleFrom(doc, 'About'));
        const box = document.createElement('div');
        box.className = 'about-box';

        doc.querySelectorAll('.content > p').forEach((paragraph) => {
            const clone = paragraph.cloneNode(true);
            clone.querySelectorAll('a[data-fancybox], a[href^="#"]').forEach((link) => {
                link.classList.add('ai-screenshot-link');
            });
            box.appendChild(clone);
        });

        section.appendChild(box);
        return section;
    }

    function renderSkills(html) {
        const doc = parseHtml(html);
        const section = createSection(sectionTitleFrom(doc, 'Skills'));

        doc.querySelectorAll('.skills-block > h3').forEach((heading) => {
            const skills = heading.nextElementSibling;
            if (!skills || !skills.classList.contains('skills')) {
                return;
            }

            const isStudio = skills.classList.contains('skills-studio');

            const category = document.createElement('div');
            category.className = isStudio ? 'skill-category skill-category-studio' : 'skill-category';

            const groupTitle = document.createElement('h4');
            groupTitle.className = isStudio ? 'skill-group-title skill-group-title-studio' : 'skill-group-title';
            groupTitle.textContent = heading.textContent.trim();
            category.appendChild(groupTitle);

            const tags = document.createElement('div');
            tags.className = 'tags';

            skills.querySelectorAll(':scope > span').forEach((skill) => {
                const tag = document.createElement('span');
                tag.className = isStudio ? 'tag tag-studio' : 'tag';
                tag.textContent = skill.textContent.trim();

                if (skill.getAttribute('title')) {
                    tag.setAttribute('title', skill.getAttribute('title'));
                }

                if ((skill.getAttribute('style') || '').includes('d93025') ||
                    skill.textContent.trim().toLowerCase() === 'bower') {
                    tag.classList.add('tag-old');
                }

                tags.appendChild(tag);
            });

            category.appendChild(tags);
            section.appendChild(category);
        });

        return section;
    }

    function splitTags(text) {
        return text
            .replace(/<br\s*\/?>/gi, ', ')
            .replace(/\s+/g, ' ')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);
    }

    function appendTags(container, values) {
        values.forEach((value) => {
            const tag = document.createElement('span');
            tag.className = 'tag';
            tag.textContent = value;
            container.appendChild(tag);
        });
    }

    function isTechLabel(text) {
        return /технолог|technologies/i.test(text);
    }

    function isIntegrationLabel(text) {
        return /інтеграц|интеграц|integrations/i.test(text);
    }

    function isProjectsLabel(text) {
        return /проєкт|проект|projects/i.test(text);
    }

    function cleanProjectNode(node) {
        const clone = node.cloneNode(true);
        clone.querySelectorAll('a[href^="#"], a[style*="float"]').forEach((link) => link.remove());
        clone.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
        return clone;
    }

    function findProjectTitleNode(cleaned) {
        const firstB = cleaned.querySelector(':scope > b');
        if (!firstB) {
            return null;
        }

        for (const node of cleaned.childNodes) {
            if (node === firstB) {
                break;
            }

            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                return null;
            }

            if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
                return null;
            }
        }

        return firstB;
    }

    function fillProjectTitle(title, titleNode) {
        Array.from(titleNode.childNodes).forEach((child) => {
            if (child.nodeType === Node.ELEMENT_NODE && child.tagName === 'A') {
                const link = document.createElement('a');
                link.className = 'project-link';
                link.href = child.getAttribute('href');
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = child.textContent.trim();
                title.appendChild(link);
                return;
            }

            if (child.nodeType === Node.ELEMENT_NODE && child.tagName === 'SPAN') {
                const span = document.createElement('span');
                span.className = 'project-link';
                span.textContent = child.textContent.trim();
                title.appendChild(span);
                return;
            }

            if (child.nodeType === Node.ELEMENT_NODE && child.tagName === 'BR') {
                return;
            }

            const text = (child.textContent || '').replace(/\s+/g, ' ');
            if (text) {
                title.appendChild(document.createTextNode(text));
            }
        });

        title.normalize();
        const last = title.lastChild;
        if (last && last.nodeType === Node.TEXT_NODE) {
            last.textContent = last.textContent.replace(/\s*:\s*$/, '').replace(/\s+$/, '');
        }
    }

    function fillProjectDescription(desc, source) {
        const clone = source.cloneNode(true);
        clone.querySelectorAll('a').forEach((link) => {
            link.className = 'project-link';
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        });
        clone.querySelectorAll('b').forEach((bold) => {
            const span = document.createElement('span');
            span.innerHTML = bold.innerHTML;
            bold.replaceWith(span);
        });
        desc.innerHTML = clone.innerHTML.replace(/\s+/g, ' ').trim();
    }

    function renderProjectItem(projectLi) {
        const cleaned = cleanProjectNode(projectLi);
        const titleNode = findProjectTitleNode(cleaned);
        const item = document.createElement('div');
        item.className = 'project-item';

        if (titleNode) {
            const title = document.createElement('div');
            title.className = 'project-title';
            fillProjectTitle(title, titleNode);
            if (title.textContent.trim()) {
                item.appendChild(title);
            }
            titleNode.remove();
        }

        const descText = cleaned.textContent.replace(/\s+/g, ' ').trim();
        if (descText) {
            const desc = document.createElement('p');
            desc.className = 'project-desc';
            fillProjectDescription(desc, cleaned);
            item.appendChild(desc);
        }

        return item;
    }

    function renderExperience(html) {
        const doc = parseHtml(html);
        const section = createSection(sectionTitleFrom(doc, 'Experience'));

        doc.querySelectorAll('ul.experience > li').forEach((jobLi) => {
            const jobItem = document.createElement('div');
            jobItem.className = 'job-item';

            const roleNode = jobLi.querySelector(':scope > strong');
            const companyNode = jobLi.querySelector(':scope > em');
            const roleText = roleNode ? roleNode.textContent.trim() : '';

            let dateText = '';
            if (roleNode && roleNode.nextSibling) {
                const afterRole = roleNode.nextSibling.textContent || '';
                const match = afterRole.match(/\(([^)]+)\)/);
                if (match) {
                    dateText = match[1].trim();
                }
            }

            const header = document.createElement('div');
            header.className = 'job-header';

            const role = document.createElement('h4');
            role.className = 'job-role';
            role.textContent = roleText;
            header.appendChild(role);

            if (dateText) {
                const date = document.createElement('span');
                date.className = 'job-date';
                date.innerHTML = `<i class="fa-regular fa-calendar"></i> ${dateText}`;
                header.appendChild(date);
            }

            jobItem.appendChild(header);

            if (companyNode) {
                const company = document.createElement('div');
                company.className = 'company-name';

                const companyLink = companyNode.querySelector('a');
                if (companyLink) {
                    const link = document.createElement('a');
                    link.className = 'company-link';
                    link.href = companyLink.getAttribute('href');
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.innerHTML = `<i class="fa-solid fa-globe"></i> ${companyLink.textContent.trim()}`;
                    company.appendChild(link);

                    const rest = companyNode.textContent.replace(companyLink.textContent, '').trim();
                    if (rest) {
                        company.appendChild(document.createTextNode(' ' + rest.replace(/^,\s*/, ', ')));
                    }
                } else {
                    company.innerHTML = `<i class="fa-solid fa-globe"></i> ${companyNode.textContent.trim()}`;
                }

                jobItem.appendChild(company);
            }

            const techContainer = document.createElement('div');
            techContainer.className = 'job-tech';
            let hasTech = false;

            jobLi.querySelectorAll(':scope > .job-block').forEach((block) => {
                const label = (block.querySelector(':scope > strong')?.textContent || '').trim();
                const paragraph = block.querySelector(':scope > p');

                if (isTechLabel(label) && paragraph) {
                    appendTags(techContainer, splitTags(paragraph.textContent));
                    hasTech = true;
                    return;
                }

                if (isIntegrationLabel(label) && paragraph) {
                    const raw = paragraph.innerHTML
                        .replace(/<br\s*\/?>/gi, ', ')
                        .replace(/Fiat:\s*/i, '')
                        .replace(/Crypto:\s*/i, '');
                    const temp = document.createElement('div');
                    temp.innerHTML = raw;
                    appendTags(techContainer, splitTags(temp.textContent));
                    hasTech = true;
                }
            });

            if (hasTech) {
                jobItem.appendChild(techContainer);
            }

            const projectsList = document.createElement('div');
            projectsList.className = 'projects-list';
            let hasProjects = false;

            jobLi.querySelectorAll(':scope > .job-block').forEach((block) => {
                const label = (block.querySelector(':scope > strong')?.textContent || '').trim();
                if (!isProjectsLabel(label)) {
                    return;
                }

                block.querySelectorAll(':scope > ul > li').forEach((projectLi) => {
                    projectsList.appendChild(renderProjectItem(projectLi));
                    hasProjects = true;
                });
            });

            if (hasProjects) {
                jobItem.appendChild(projectsList);
            }

            section.appendChild(jobItem);
        });

        return section;
    }

    function setupPrintGuard() {
        const originalPrint = window.print.bind(window);

        window.print = function () {
            if (!document.documentElement.classList.contains('pdf-content-ready')) {
                alert('Зачекайте: контент резюме ще завантажується.');
                return;
            }
            originalPrint();
        };

        window.addEventListener('beforeprint', () => {
            if (!document.documentElement.classList.contains('pdf-content-ready')) {
                alert('Зачекайте: контент резюме ще завантажується.');
            }
        });
    }

    async function init() {
        const mount = document.getElementById('pdf-dynamic');
        if (!mount) {
            return;
        }

        setupPrintGuard();
        document.documentElement.classList.remove('pdf-content-ready');
        mount.innerHTML = '<div class="section"><p class="pdf-loading">Loading resume content…</p></div>';

        try {
            const [aboutHtml, skillsHtml, experienceHtml] = await Promise.all([
                fetchBlock('about.html'),
                fetchBlock('skills.html'),
                fetchBlock('experience.html')
            ]);

            mount.replaceChildren(
                renderAbout(aboutHtml),
                renderSkills(skillsHtml),
                renderExperience(experienceHtml)
            );

            document.documentElement.classList.add('pdf-content-ready');
        } catch (error) {
            console.error(error);
            mount.innerHTML = '<div class="section"><p class="pdf-loading">Failed to load resume content from interactive blocks.</p></div>';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
