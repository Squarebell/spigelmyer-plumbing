const repo = "Squarebell/spigelmyer-plumbing";
const root = "public/images/gallery/";
const catalog = root + "catalog.json";
const $ = id => document.getElementById(id);
const options = [...$("filter").options].slice(2);
const names = new Map(options.map(o => [o.value, o.text]));
const galleryOptions = () => options.map(o => o.cloneNode(true));
$("assign").append(...galleryOptions());
const status = msg => $("status").textContent = msg;
const path = row => root + row.category + "/" + row.file;
const label = row => names.get(row.category) || "Needs a gallery";
const selected = new Set();
let rows = [], token = "", head, tree, hashes, busy = false;
const changes = () => rows.filter(r => r.removed || !r.saved ||
  r.saved.category !== r.category || r.saved.alt !== r.alt);
const visible = () => rows.filter(r => !r.removed && (!$("filter").value ||
  $("filter").value === (r.category || "pending")));

function update() {
  const shown = visible(), dirty = changes();
  $("count").textContent = shown.length + " shown · " + selected.size + " selected · " + dirty.length + (dirty.length === 1 ? " change" : " changes");
  $("review").disabled = busy || !dirty.length;
  $("assign").disabled = $("remove").disabled = busy || !selected.size;
  $("all").checked = !!shown.length && shown.every(r => selected.has(r));
  $("all").indeterminate = !!selected.size && !$("all").checked;
}
function draw() {
  const grid = $("grid");
  grid.replaceChildren();
  for (const row of visible()) {
    const card = document.createElement("article");
    const tag = document.createElement("label"), check = document.createElement("input");
    check.type = "checkbox";
    check.checked = selected.has(row);
    check.onchange = () => { check.checked ? selected.add(row) : selected.delete(row); update(); };
    tag.append(check, row.saved ? " Published" : row.suggested ? " Suggested · review" : " New photo");
    const zoom = document.createElement("button"), img = new Image();
    img.src = row.url;
    img.alt = row.alt || label(row) + " photo";
    zoom.append(img);
    zoom.onclick = () => {
      $("preview").querySelector("img").src = row.url;
      $("preview").showModal();
    };
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Gallery");
    select.append(new Option("Choose a gallery", ""), ...galleryOptions());
    select.value = row.category;
    select.onchange = () => {
      row.category = select.value;
      row.suggested = false;
      selected.clear();
      draw();
    };
    const alt = document.createElement("input");
    alt.placeholder = "Description (optional)";
    alt.setAttribute("aria-label", "Photo description");
    alt.maxLength = 140;
    alt.value = row.alt;
    alt.oninput = () => { row.alt = alt.value; update(); };
    card.append(tag, zoom, select, alt);
    grid.append(card);
  }
  update();
}

$("filter").onchange = () => { selected.clear(); draw(); };
$("all").onchange = () => {
  selected.clear();
  if ($("all").checked) visible().forEach(r => selected.add(r));
  draw();
};
$("assign").onchange = () => {
  if (!$("assign").value) return;
  selected.forEach(r => { r.category = $("assign").value; r.suggested = false; });
  $("assign").value = "";
  selected.clear();
  draw();
};
$("remove").onclick = () => {
  if (!confirm("Remove " + selected.size + " selected photos? Published photos stay online until you publish.")) return;
  for (const r of selected) {
    if (r.saved) r.removed = true;
    else { URL.revokeObjectURL(r.url); rows.splice(rows.indexOf(r), 1); }
  }
  selected.clear();
  draw();
  status("Removed from the draft. Reload to discard all unpublished changes.");
};
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());
$("auth").onclose = () => { $("token").value = ""; };
window.onbeforeunload = e => {
  if (busy || changes().length) { e.preventDefault(); e.returnValue = true; }
};

async function run(task) {
  if (busy) return;
  busy = true;
  document.querySelector("main").inert = true;
  $("connect").disabled = true;
  try { await task(); }
  catch (error) { status(error.message); }
  finally {
    busy = false;
    document.querySelector("main").inert = false;
    $("connect").disabled = false;
    draw();
  }
}

function suggest(name) {
  if (/water[ _-]?heater|tankless/i.test(name)) return "water-heaters";
  if (/boiler|radiant|heating/i.test(name)) return "heating";
  if (/bath|shower|toilet|vanity/i.test(name)) return "bathrooms";
  if (/kitchen|dishwasher/i.test(name)) return "kitchens";
  if (/laundry|washer|dryer/i.test(name)) return "laundry";
  return "";
}
async function optimize(file) {
  if (!["image/jpeg","image/png","image/webp","image/heic","image/heif"].includes(file.type) && !/\.hei[cf]$/i.test(file.name)) throw Error();
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .87));
  if (!blob) throw Error();
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const id = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,"0")).join("");
  return {blob, file: id + ".jpg"};
}
function add(files) {
  const list = Array.from(files);
  run(async () => {
    let added = 0, duplicates = 0;
    const skipped = [];
    const current = $("filter").value;
    for (const [i,file] of list.entries()) {
      status("Preparing " + (i + 1) + " of " + list.length + "…");
      try {
        const photo = await optimize(file);
        const existing = rows.find(r => r.file === photo.file);
        if (existing) { existing.removed = false; duplicates++; continue; }
        const category = names.has(current) ? current : suggest(file.name);
        rows.push({...photo, category, suggested: !!category && !names.has(current),
          alt:"", url:URL.createObjectURL(photo.blob)});
        added++;
      } catch { skipped.push(file.name); }
    }
    $("filter").value = "";
    selected.clear();
    status(added + " added · " + duplicates + " already present. Check gallery choices before publishing." +
      (skipped.length ? " Could not read " + skipped.join(", ") + ". Try JPEG." : ""));
  });
}
$("files").onchange = e => { add(e.target.files); e.target.value = ""; };
$("drop").ondragover = e => { e.preventDefault(); $("drop").classList.add("active"); };
$("drop").ondragleave = () => $("drop").classList.remove("active");
$("drop").ondrop = e => { e.preventDefault(); $("drop").classList.remove("active"); add(e.dataTransfer.files); };


// The bearer token stays in this module's memory. Never send it to a URL from site data.
const upstream = "https://api.github.com/repos/" + repo;
const assetRoot = new URL("../gallery/", document.querySelector("header img").src);
const conflictMessage = "The website changed since you connected. Reload and review the latest gallery before trying again.";
const fields = ({file, category, alt}) => ({file, category, alt});
let reviewAfterLogin = false;

async function github(endpoint, method = "GET", body) {
  const headers = {Authorization: "Bearer " + token, Accept: "application/vnd.github+json"};
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(upstream + endpoint, {
      method, headers, body: JSON.stringify(body), redirect: "error",
      cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(60000)
    });
  } catch {
    throw Error("Could not reach GitHub. Check your connection and the repository before retrying.");
  }
  if (res.status === 401 || res.status === 404)
    throw Error("Check your GitHub token and repository access. Use Connect GitHub to try again.");
  if (res.status === 403)
    throw Error("GitHub refused this action. Check Contents permissions or try again later.");
  if (res.status === 409 || (method === "PATCH" && res.status === 422))
    throw Error(conflictMessage);
  if (!res.ok) throw Error("GitHub returned error " + res.status + ". Your draft is still in this tab.");
  return res.json();
}

function disconnect() {
  token = "";
  $("connect").textContent = "Connect GitHub";
}

async function loadPublished() {
  status("Loading the gallery from GitHub...");
  const commit = await github("/commits/main");
  if (head === commit.sha) return;
  const base = commit.commit.tree.sha;
  const snapshot = await github("/git/trees/" + base + "?recursive=1");
  const index = new Map(snapshot.tree.filter(i => i.type === "blob").map(i => [i.path, i.sha]));
  if (snapshot.truncated || !index.has(catalog)) throw Error("GitHub could not load the complete gallery.");
  const blob = await github("/git/blobs/" + index.get(catalog));
  const bytes = Uint8Array.from(atob(blob.content), c => c.charCodeAt(0));
  const photos = JSON.parse(new TextDecoder().decode(bytes));
  const seen = new Set();
  const published = photos.map(item => {
    if (!names.has(item.category) || !/^[a-z0-9_-]+\.(?:jpe?g|png|webp|gif)$/i.test(item.file)
        || !index.has(path(item)) || seen.has(item.file) || typeof item.alt !== "string")
      throw Error("One or more gallery records need repair. No files changed.");
    seen.add(item.file);
    const url = new URL(item.category + "/" + item.file, assetRoot).href;
    return {...fields(item), saved: fields(item), url};
  });
  const edited = changes().filter(r => r.saved);
  for (const row of edited) {
    const idx = published.findIndex(r => r.file === row.file);
    if (idx < 0 || published[idx].category !== row.saved.category || published[idx].alt !== row.saved.alt)
      throw Error(conflictMessage);
    published[idx] = row;
  }
  const drafts = rows.filter(r => !r.saved && !seen.has(r.file));
  selected.clear();
  rows = [...published, ...drafts];
  head = commit.sha;
  tree = base;
  hashes = index;
}

function askLogin(review) {
  reviewAfterLogin = review;
  $("auth").showModal();
  $("token").focus();
}
$("connect").onclick = () => {
  if (!token) return askLogin(false);
  disconnect();
  status("Disconnected. Your changes stay in this tab until you reload.");
};
$("token").onkeydown = e => { if (e.key === "Enter") $("login").click(); };
$("login").onclick = () => {
  token = $("token").value.trim();
  $("token").value = "";
  $("auth").close();
  run(async () => {
    try {
      if (!token.startsWith("github_pat_")) throw Error("Please connect with a fine-grained GitHub token.");
      await loadPublished();
      $("connect").textContent = "Disconnect";
      status("Connected. " + rows.filter(r => r.saved).length + " published photos loaded.");
    } catch (e) {
      disconnect();
      throw e;
    }
  }).then(() => { if (token && reviewAfterLogin && changes().length) reviewChanges(); });
};

function reviewChanges() {
  if (busy || !changes().length) return;
  if (rows.some(r => !r.removed && !names.has(r.category))) {
    $("filter").value = "pending";
    selected.clear();
    draw();
    status("Choose a gallery for the remaining photos, then review again.");
    $("status").scrollIntoView({block: "center"});
    return;
  }
  if (!token) return askLogin(true);
  const list = $("summary");
  list.replaceChildren();
  for (const row of changes()) {
    const entry = document.createElement("div"), image = new Image();
    image.src = row.url;
    image.alt = row.alt;
    const text = row.removed ? "Remove from " + label(row.saved)
      : !row.saved ? "Add to " + label(row)
      : row.saved.category !== row.category ? "Move from " + label(row.saved) + " to " + label(row)
      : "Edit description in " + label(row);
    entry.append(image, text + (row.alt ? " - " + row.alt : ""));
    list.append(entry);
  }
  $("confirm").showModal();
  list.scrollTop = 0;
}
$("review").onclick = reviewChanges;

function asBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(Error("Could not read the photo. Please choose it again."));
    reader.readAsDataURL(blob);
  });
}

// Stage all edits as a single Git tree. No gallery change is visible until the final fast-forward.
async function publishGallery() {
  if (!token || !head || !changes().length) return;
  status("Checking for other edits...");
  if ((await github("/git/ref/heads/main")).object.sha !== head) throw Error(conflictMessage);
  const remaining = rows.filter(r => !r.removed);
  const edits = [], next = new Map(hashes);
  const uploads = remaining.filter(r => !r.saved);
  let done = 0;
  function stage(filePath, sha) {
    edits.push({path:filePath, type:"blob", mode:"100644", sha});
    if (sha) next.set(filePath, sha);
    else next.delete(filePath);
  }
  for (const r of changes()) {
    if (r.saved && (r.removed || r.category !== r.saved.category)) stage(path(r.saved), null);
    if (r.removed || (r.saved && r.category === r.saved.category)) continue;
    if (!names.has(r.category) || hashes.has(path(r))) throw Error("A photo already exists at this location.");
    if (r.saved) stage(path(r), hashes.get(path(r.saved)));
    else {
      status("Uploading " + (++done) + " of " + uploads.length + " photos...");
      const upload = await github("/git/blobs", "POST", {encoding:"base64", content:await asBase64(r.blob)});
      stage(path(r), upload.sha);
    }
  }
  status("Saving the gallery...");
  const content = JSON.stringify(remaining.map(fields), null, 2) + "\n";
  const data = await github("/git/blobs", "POST", {encoding:"utf-8", content});
  stage(catalog, data.sha);
  const result = await github("/git/trees", "POST", {base_tree:tree, tree:edits});
  const commit = await github("/git/commits", "POST", {
    message:"Update project gallery", tree:result.sha, parents:[head]
  });
  await github("/git/refs/heads/main", "PATCH", {sha:commit.sha, force:false});
  hashes = next;
  tree = result.sha;
  head = commit.sha;
  rows.filter(r => r.removed).forEach(r => URL.revokeObjectURL(r.url));
  rows = remaining;
  rows.forEach(r => { r.saved = fields(r); delete r.blob; });
  selected.clear();
  $("filter").value = "";
  status("Saved to GitHub. The website will update after deployment.");
  const link = document.createElement("a");
  link.href = "https://github.com/" + repo + "/actions";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Check deployment";
  $("status").append(" ", link);
}
$("publish").onclick = () => {
  if (!$("confirm").open) return;
  $("confirm").close();
  $("status").scrollIntoView({block:"center"});
  run(publishGallery);
};
rows = JSON.parse(document.querySelector("main").dataset.photos).map(item => ({
  ...item, saved: fields(item), url: new URL(item.category + "/" + item.file, assetRoot).href
}));
draw();
