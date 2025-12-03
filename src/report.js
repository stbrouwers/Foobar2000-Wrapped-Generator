export function generateHtml(data) {
    const artistsJson = JSON.stringify(data.topArtists);
    const tracksJson = JSON.stringify(data.topTracks);
    const maxHour = Math.max(...data.hourlyActivity);

    const css = `
        :root { --bg: #0f0f0f; --card: #181818; --text: #fff; --sub: #888; --accent: #1DB954; --flac: #00e676; --mp3: #ff5252; --wav: #2979ff; --m4a: #ab47bc; }
        body { background: var(--bg); color: var(--text); font-family: 'Inter', sans-serif; margin: 0; padding: 40px; }
        .container { max-width: 1100px; margin: 0 auto; }
        h1 { font-size: 3.5rem; font-weight: 900; margin-bottom: 5px; background: linear-gradient(90deg, var(--accent), #1ed760); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        
        /* Layout */
        .section-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; border-bottom: 1px solid #333; padding-bottom: 10px; margin-top: 50px;}
        .section-title { font-size: 1.8rem; font-weight: 700; margin: 0; }
        .expand-btn { background: transparent; border: 1px solid #444; color: #888; padding: 5px 15px; border-radius: 20px; cursor: pointer; font-size: 0.8rem; transition: all 0.2s;}
        .expand-btn:hover { border-color: #fff; color: #fff; }

        .list-container { display: flex; flex-direction: column; gap: 10px; transition: all 0.3s; }
        
        /* Standard List Item */
        .item { display: flex; align-items: center; background: var(--card); padding: 12px; border-radius: 8px; transition: transform 0.2s; border: 1px solid transparent; }
        .item:hover { transform: border-color: #333; background: #222; z-index: 10; }
        
        /* Compact Grid Mode */
        .list-container.compact { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
        .list-container.compact .item { flex-direction: column; align-items: flex-start; padding: 15px; text-align: left; }
        .list-container.compact .rank { display: none; }
        .list-container.compact .art { margin: 0 0 10px 0; width: 60px; height: 60px; }
        .list-container.compact .badges { margin-top: 8px; flex-wrap: wrap; }
        .list-container.compact .sub { font-size: 0.75rem; margin-top: 2px; }

        /* Elements */
        .rank { font-size: 1.2rem; font-weight: 900; width: 40px; color: var(--accent); text-align: center; margin-right: 10px; flex-shrink: 0;}
        .art { width: 55px; height: 55px; background: #333; border-radius: 6px; background-size: cover; background-position: center; margin-right: 20px; flex-shrink: 0; position: relative; }
        .info { flex: 1; min-width: 0; }
        .title { font-weight: 700; font-size: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sub { color: var(--sub); font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        
        /* Badges */
        .badges { display: flex; gap: 5px; margin-left: 15px; flex-shrink: 0; }
        .badge { font-size: 0.65rem; padding: 2px 6px; border-radius: 4px; font-weight: bold; text-transform: uppercase; background: #333; color: #ccc; }
        .b-flac { color: var(--flac); border: 1px solid var(--flac); background: rgba(0, 230, 118, 0.1); }
        .b-mp3 { color: var(--mp3); border: 1px solid var(--mp3); background: rgba(255, 82, 82, 0.1); }
        .b-wav { color: var(--wav); border: 1px solid var(--wav); background: rgba(41, 121, 255, 0.1); }
        .b-m4a { color: var(--m4a); border: 1px solid var(--m4a); background: rgba(171, 71, 188, 0.1); }
        .b-bit { color: #888; border: 1px solid #444; }

        /* Chart */
        .chart-section { margin-top: 60px; background: var(--card); padding: 30px; border-radius: 12px; border: 1px solid #222; }
        .chart-container { display: flex; align-items: flex-end; height: 150px; gap: 4px; padding: 20px 0; }
        .bar { flex: 1; background: var(--accent); border-radius: 4px 4px 0 0; opacity: 0.6; position: relative; }
        .bar:hover { opacity: 1; }
        .bar:hover::after { content: attr(data-count); position: absolute; top: -25px; left: 50%; transform: translateX(-50%); background: #fff; color: #000; padding: 2px 6px; border-radius: 4px; font-size: 0.7rem; font-weight: bold; }
        
        /* Modal (Same as before) */
        .modal-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.85); z-index: 100; justify-content: center; align-items: center; backdrop-filter: blur(5px); }
        .modal-content { background: #1a1a1a; width: 90%; max-width: 500px; max-height: 80vh; overflow-y: auto; border-radius: 16px; padding: 30px; border: 1px solid #333; }
        .close-btn { position: absolute; top: 15px; right: 20px; font-size: 24px; cursor: pointer; color: #666; }
        .modal-header { display: flex; align-items: center; margin-bottom: 25px; border-bottom: 1px solid #333; padding-bottom: 20px; }
        .modal-art { width: 100px; height: 100px; background: #333; border-radius: 8px; background-size: cover; background-position: center; margin-right: 20px; }
        .modal-track-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #2a2a2a; font-size: 0.9rem; }
    `;

    return `<!DOCTYPE html>
    <html>
    <head><title>Foobar Wrapped</title><style>${css}</style></head>
    <body>
        <div class="container">
            <h1>Foobar Wrapped</h1>
            <div style="color: #666;">${data.totalPlays.toLocaleString()} plays analyzed</div>

            <div class="section-header">
                <h2 class="section-title">Top Artists</h2>
                <button class="expand-btn" onclick="toggleSection('artists')">Show All 50</button>
            </div>
            <div id="artists-list" class="list-container"></div>

            <div class="section-header">
                <h2 class="section-title">Top Tracks</h2>
                <button class="expand-btn" onclick="toggleSection('tracks')">Show All 50</button>
            </div>
            <div id="tracks-list" class="list-container"></div>

            <div class="chart-section">
                <h2 style="margin:0; font-size:1.2rem;">Listening Clock</h2>
                <div class="chart-container">
                    ${data.hourlyActivity.map((count, h) => `
                        <div class="bar" style="height: ${count > 0 ? Math.max(5, (count / maxHour) * 100) : 0}%" data-count="${count}"></div>
                    `).join('')}
                </div>
                <div style="display:flex; justify-content:space-between; color:#666; font-size:0.7rem;">
                    <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
                </div>
            </div>

            <div style="text-align:center; margin-top:50px; color:#444; padding-bottom:40px;">
                Generated by Foobar Wrapped Generator
            </div>
        </div>

        <div id="modal" class="modal-overlay" onclick="if(event.target.id==='modal') this.style.display='none'">
            <div class="modal-content">
                <span class="close-btn" onclick="document.getElementById('modal').style.display='none'">&times;</span>
                <div class="modal-header">
                    <div id="m-art" class="modal-art"></div>
                    <div>
                        <h2 id="m-name" style="margin:0; font-size: 1.8rem;">Artist</h2>
                        <div id="m-plays" style="color:var(--accent); font-weight:bold;">0 Total Plays</div>
                    </div>
                </div>
                <div id="m-list"></div>
            </div>
        </div>

        <script>
            // DATA INJECTION
            const artistsData = ${artistsJson};
            const tracksData = ${tracksJson};
            
            const state = {
                artists: { expanded: false },
                tracks: { expanded: false }
            };

            function getFormatBadge(track) {
                if (!track.format) return '';
                const fmt = track.format.toLowerCase();
                let cls = 'b-bit';
                if (fmt.includes('flac')) cls = 'b-flac';
                else if (fmt.includes('mp3') || fmt.includes('mpeg')) cls = 'b-mp3';
                else if (fmt.includes('wav')) cls = 'b-wav';
                else if (fmt.includes('m4a') || fmt.includes('aac')) cls = 'b-m4a';
                
                const fmtLabel = fmt.includes('mpeg') ? 'MP3' : fmt;
                return \`<span class="badge \${cls}">\${fmtLabel}</span>\`;
            }

            function getBitrateBadge(track) {
                if (!track.bitrate) return '';
                return \`<span class="badge b-bit">\${track.bitrate}k</span>\`;
            }

            function renderArtists() {
                const container = document.getElementById('artists-list');
                const isExpanded = state.artists.expanded;
                const limit = isExpanded ? 50 : 10;
                
                // Toggle Class for CSS Grid
                container.className = isExpanded ? 'list-container compact' : 'list-container';

                container.innerHTML = artistsData.slice(0, limit).map((a, i) => {
                    const img = a.image ? "background-image: url('" + a.image.replace(/\\\\/g, '/') + "')" : "";
                    
                    return \`
                    <div class="item" onclick="openModal(\${i})">
                        <span class="rank">#\${i+1}</span>
                        <div class="art" style="\${img}"></div>
                        <div class="info">
                            <div class="title">\${a.name}</div>
                            <div class="sub">\${a.totalPlays} plays</div>
                        </div>
                    </div>
                    \`;
                }).join('');
            }

            function renderTracks() {
                const container = document.getElementById('tracks-list');
                const isExpanded = state.tracks.expanded;
                const limit = isExpanded ? 50 : 10;
                
                container.className = isExpanded ? 'list-container compact' : 'list-container';

                container.innerHTML = tracksData.slice(0, limit).map((t, i) => {
                    const img = t.imagePath ? "background-image: url('" + t.imagePath.replace(/\\\\/g, '/') + "')" : "";
                    
                    return \`
                    <div class="item" style="cursor:default">
                        <span class="rank">#\${i+1}</span>
                        <div class="art" style="\${img}"></div>
                        <div class="info">
                            <div class="title">\${t.title}</div>
                            <div class="sub">\${t.artist}</div>
                        </div>
                        <div class="badges">
                            \${getFormatBadge(t)}
                            \${getBitrateBadge(t)}
                            \${t.year ? \`<span class="badge b-bit">\${t.year}</span>\` : ''}
                        </div>
                    </div>
                    \`;
                }).join('');
            }

            function toggleSection(section) {
                state[section].expanded = !state[section].expanded;
                const btn = document.querySelector(\`button[onclick="toggleSection('\${section}')"]\`);
                btn.innerText = state[section].expanded ? 'Show Less' : 'Show All 50';
                
                if (section === 'artists') renderArtists();
                if (section === 'tracks') renderTracks();
            }

            function openModal(index) {
                const artist = artistsData[index];
                const modal = document.getElementById('modal');
                document.getElementById('m-name').innerText = artist.name;
                document.getElementById('m-plays').innerText = artist.totalPlays + ' Plays';
                
                const artDiv = document.getElementById('m-art');
                artDiv.style.backgroundImage = artist.image ? "url('" + artist.image.replace(/\\\\/g, '/') + "')" : "none";
                artDiv.style.backgroundColor = artist.image ? 'transparent' : '#333';

                const list = document.getElementById('m-list');
                list.innerHTML = artist.tracks.map((t, i) => \`
                    <div class="modal-track-row">
                        <div style="display:flex; align-items:center;">
                            <span style="color:#555; width:25px; text-align:center; margin-right:10px;">\${i+1}</span>
                            <span style="font-weight:bold;">\${t.title}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:5px;">
                            \${getFormatBadge(t)}
                            <span style="color:#666; font-size:0.8rem; margin-left:10px;">\${t.count}</span>
                        </div>
                    </div>
                \`).join('');
                
                modal.style.display = 'flex';
            }

            // Initial Render
            renderArtists();
            renderTracks();
        </script>
    </body>
    </html>`;
}