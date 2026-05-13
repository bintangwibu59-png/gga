// ============================================
// NEBOLUSVERSE - MANGADEX API INTEGRATION
// API Key: eqD3fYI5QegxdxwWWXNZLgiMUne95tc7
// ============================================

const API_KEY = 'eqD3fYI5QegxdxwWWXNZLgiMUne95tc7';
const BASE_URL = 'https://api.mangadex.org';

let currentPage = 0;
let currentSearch = '';
let currentGenre = 'all';
let currentSort = 'latest';
let totalResults = 0;
let genreList = [];

// DOM Elements
const mangaGrid = document.getElementById('mangaGrid');
const searchInput = document.getElementById('searchInput');
const genreFilter = document.getElementById('genreFilter');
const sortFilter = document.getElementById('sortFilter');
const searchBtn = document.getElementById('searchBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');
const mangaCount = document.getElementById('mangaCount');
const apiStatus = document.getElementById('apiStatus');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');

// Initialize
async function init() {
    console.log('%c✦ NEBOLUSVERSE MANGADEX ACTIVATED ✦', 'color: #00ff88; font-size: 20px; font-weight: bold;');
    console.log('%cAPI Key Loaded | Unlimited Access', 'color: #ff0066; font-size: 14px;');
    
    await loadGenres();
    await loadManga();
    checkAPIStatus();
}

// Check API Status
async function checkAPIStatus() {
    try {
        const response = await fetch(`${BASE_URL}/ping`);
        if (response.ok) {
            apiStatus.innerHTML = '●';
            apiStatus.style.color = '#00ff88';
        } else {
            apiStatus.innerHTML = '○';
            apiStatus.style.color = '#ff0066';
        }
    } catch (error) {
        apiStatus.innerHTML = '○';
        apiStatus.style.color = '#ff0066';
    }
}

// Load Genres from API
async function loadGenres() {
    try {
        const response = await fetch(`${BASE_URL}/manga/tag`);
        const data = await response.json();
        
        genreList = data.data;
        
        genreFilter.innerHTML = '<option value="all">All Genres</option>';
        
        genreList.forEach(genre => {
            const attrs = genre.attributes;
            if (attrs.group === 'genre') {
                const option = document.createElement('option');
                option.value = attrs.name.en;
                option.textContent = attrs.name.en;
                genreFilter.appendChild(option);
            }
        });
        
        console.log(`Loaded ${genreList.length} genres`);
    } catch (error) {
        console.error('Error loading genres:', error);
    }
}

// Load Manga from API
async function loadManga() {
    showLoading();
    
    try {
        let url = `${BASE_URL}/manga?limit=24&offset=${currentPage * 24}&includes[]=cover_art&includes[]=author&includes[]=artist`;
        
        // Add search
        if (currentSearch) {
            url += `&title=${encodeURIComponent(currentSearch)}`;
        }
        
        // Add sorting
        switch(currentSort) {
            case 'latest':
                url += `&order[updatedAt]=desc`;
                break;
            case 'popular':
                url += `&order[followedCount]=desc`;
                break;
            case 'alphabetical':
                url += `&order[title]=asc`;
                break;
        }
        
        // Add genre filter
        if (currentGenre !== 'all') {
            const genreTag = genreList.find(g => g.attributes.name.en === currentGenre);
            if (genreTag) {
                url += `&includedTags[]=${genreTag.id}`;
            }
        }
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`
            }
        });
        
        const data = await response.json();
        totalResults = data.total;
        mangaCount.textContent = Math.min(data.total, 1000);
        
        renderManga(data.data);
        updatePagination();
        
    } catch (error) {
        console.error('Error loading manga:', error);
        mangaGrid.innerHTML = '<div class="loading">⚠️ Error loading manga. Please try again.</div>';
    }
}

// Render Manga Cards
function renderManga(mangaList) {
    if (!mangaList || mangaList.length === 0) {
        mangaGrid.innerHTML = '<div class="loading">No manga found. Try another search!</div>';
        return;
    }
    
    mangaGrid.innerHTML = mangaList.map(manga => {
        const attrs = manga.attributes;
        const title = attrs.title?.en || Object.values(attrs.title)[0] || 'Unknown Title';
        const description = attrs.description?.en || 'No description available';
        const coverFile = getCoverFile(manga);
        const coverUrl = coverFile ? `https://uploads.mangadex.org/covers/${manga.id}/${coverFile}` : 'https://via.placeholder.com/220x300?text=No+Cover';
        const year = attrs.year || 'N/A';
        const status = attrs.status || 'unknown';
        
        return `
            <div class="manga-card" onclick="showDetail('${manga.id}')">
                <img class="manga-cover" src="${coverUrl}" alt="${title}" loading="lazy" onerror="this.src='https://via.placeholder.com/220x300?text=No+Cover'">
                <div class="manga-info">
                    <div class="manga-title">${escapeHtml(title)}</div>
                    <div class="manga-desc">${escapeHtml(description.substring(0, 100))}...</div>
                    <div class="manga-meta">
                        <span>📅 ${year}</span>
                        <span>📖 ${status}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Get Cover File
function getCoverFile(manga) {
    const coverRelation = manga.relationships?.find(rel => rel.type === 'cover_art');
    return coverRelation?.attributes?.fileName || null;
}

// Show Manga Detail
async function showDetail(mangaId) {
    try {
        const response = await fetch(`${BASE_URL}/manga/${mangaId}?includes[]=cover_art&includes[]=author&includes[]=artist`, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`
            }
        });
        
        const data = await response.json();
        const manga = data.data;
        const attrs = manga.attributes;
        
        const title = attrs.title?.en || Object.values(attrs.title)[0] || 'Unknown Title';
        const description = attrs.description?.en || 'No description available';
        const coverFile = getCoverFile(manga);
        const coverUrl = coverFile ? `https://uploads.mangadex.org/covers/${manga.id}/${coverFile}` : 'https://via.placeholder.com/400x600?text=No+Cover';
        
        // Get chapters
        const chaptersResponse = await fetch(`${BASE_URL}/manga/${mangaId}/feed?limit=10&order[chapter]=desc`, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`
            }
        });
        const chaptersData = await chaptersResponse.json();
        const chapters = chaptersData.data || [];
        
        modalBody.innerHTML = `
            <div style="text-align: center;">
                <img class="modal-cover" src="${coverUrl}" alt="${title}" style="width: 200px; border-radius: 15px;">
                <h2 class="modal-title">${escapeHtml(title)}</h2>
                <div class="modal-desc">${escapeHtml(description)}</div>
                <div class="modal-chapters">
                    <h3 style="color: #00ff88; margin-bottom: 10px;">📖 Latest Chapters</h3>
                    ${chapters.slice(0, 10).map(ch => {
                        const chAttrs = ch.attributes;
                        return `
                            <div style="padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.1);">
                                Chapter ${chAttrs.chapter || '?'}: ${chAttrs.title || 'No title'}
                                <span style="color: #666; font-size: 11px; float: right;">
                                    ${new Date(chAttrs.publishAt).toLocaleDateString()}
                                </span>
                            </div>
                        `;
                    }).join('')}
                    ${chapters.length === 0 ? '<p>No chapters available</p>' : ''}
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        
    } catch (error) {
        console.error('Error loading detail:', error);
        modalBody.innerHTML = '<div class="loading">Error loading manga details</div>';
        modal.style.display = 'block';
    }
}

// Update Pagination
function updatePagination() {
    const totalPages = Math.ceil(Math.min(totalResults, 1000) / 24);
    pageInfo.textContent = `Page ${currentPage + 1} of ${totalPages || 1}`;
    
    prevBtn.disabled = currentPage === 0;
    nextBtn.disabled = currentPage >= totalPages - 1;
}

// Show Loading
function showLoading() {
    mangaGrid.innerHTML = '<div class="loading">📚 Loading manga from MangaDex API...</div>';
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event Listeners
searchBtn.addEventListener('click', () => {
    currentSearch = searchInput.value;
    currentPage = 0;
    loadManga();
});

genreFilter.addEventListener('change', () => {
    currentGenre = genreFilter.value;
    currentPage = 0;
    loadManga();
});

sortFilter.addEventListener('change', () => {
    currentSort = sortFilter.value;
    currentPage = 0;
    loadManga();
});

prevBtn.addEventListener('click', () => {
    if (currentPage > 0) {
        currentPage--;
        loadManga();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

nextBtn.addEventListener('click', () => {
    currentPage++;
    loadManga();
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        currentSearch = searchInput.value;
        currentPage = 0;
        loadManga();
    }
});

// Modal close
document.querySelector('.close').onclick = () => {
    modal.style.display = 'none';
};

window.onclick = (event) => {
    if (event.target === modal) {
        modal.style.display = 'none';
    }
};

// Start
init();