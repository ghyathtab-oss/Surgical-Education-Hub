export function allowed(path) {
  return /^public\/(data\/(settings|categories|lectures|questions|exams|flashcards|cases|osce|announcements|version)\.json|content\/lectures\/[\w-]+\/(attachments\/)?[\w-]+\.(json|pdf|webp|png|jpe?g))$/.test(
    path,
  );
}
export class GitHubService {
  #token = "";
  base = "";
  branch = "";
  sha = "";
  tree = "";
  files = [];
  disconnect() {
    this.#token = "";
    this.sha = "";
  }
  async api(path, method = "GET", body = undefined) {
    if (!this.#token) throw Error("انتهت الجلسة");
    const r = await fetch(this.base + (path ? "/" + path : ""), {
      method,
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + this.#token,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      if (r.status === 401) this.disconnect();
      throw Error(
        r.status +
          " " +
          ({
            401: "رمز غير صالح أو منتهي",
            403: "راجع الصلاحيات وحماية الفرع وحد الطلبات",
            404: "تحقق من الوصول والمستودع والفرع",
            409: "تعارض، أعد الاتصال",
            422: "تعارض أو فرع محمي أو بيانات غير صالحة",
            429: "تجاوز حد الطلبات، حاول لاحقًا",
          }[r.status] || "GitHub API"),
      );
    }
    return r.json();
  }
  async connect(owner, repo, branch, token) {
    if (
      ![owner, repo].every((x) => /^[\w-][\w.-]*$/.test(x)) ||
      !/^([\w-][\w.-]*\/)*[\w-][\w.-]*$/.test(branch)
    )
      throw Error("Invalid repository");
    this.base = "https://api.github.com/repos/" + owner + "/" + repo;
    this.branch = branch;
    this.#token = token;
    const repoInfo = await this.api("");
    if (!repoInfo.permissions?.push) throw Error("لا توجد صلاحية دفع للحساب");
    await this.refresh();
  }
  async verifyAccess() {
    await this.api("git/blobs", "POST", {
      content: "Surgical Education Hub access check",
      encoding: "utf-8",
    });
  }
  async head() {
    return (await this.api("git/ref/heads/" + this.branch)).object.sha;
  }
  async refresh() {
    const sha = await this.head(),
      tree = (await this.api("git/commits/" + sha)).tree.sha;
    const info = await this.api("git/trees/" + tree + "?recursive=1");
    if (info.truncated) throw Error("Repository tree too large");
    this.files = info.tree.filter(
      (x) => x.type === "blob" && x.path.startsWith("public/"),
    );
    this.sha = sha;
    this.tree = tree;
  }
  async json(name) {
    const path = "public/data/" + name + ".json";
    if (!allowed(path)) throw Error("Invalid path");
    const info = this.files.find((x) => x.path === path);
    if (!info) throw Error(path);
    const blob = await this.api("git/blobs/" + info.sha);
    return JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(blob.content), (c) => c.charCodeAt(0)),
      ),
    );
  }
  async publish(changes, stage, signal, viaPR = false) {
    const parent = this.sha,
      base_tree = this.tree;
    if (!parent || parent !== (await this.head()))
      throw Error("تغيّر الفرع. احفظ مسودتك وأعد الاتصال لمراجعة التعديلات.");
    const tree = [];
    for (const [path, data] of Object.entries(changes)) {
      signal.throwIfAborted();
      if (!allowed(path)) throw Error("Invalid path");
      stage(path);
      let sha = null;
      if (data !== null) {
        const binary = data instanceof Blob;
        let content = "";
        if (binary) {
          const a = new Uint8Array(await data.arrayBuffer());
          for (let i = 0; i < a.length; i += 24576)
            content += btoa(String.fromCharCode(...a.subarray(i, i + 24576)));
        } else content = JSON.stringify(data, null, 2);
        sha = (
          await this.api("git/blobs", "POST", {
            content,
            encoding: binary ? "base64" : "utf-8",
          })
        ).sha;
      }
      tree.push({ path, sha, mode: "100644", type: "blob" });
    }
    signal.throwIfAborted();
    stage("Committing");
    const next = await this.api("git/trees", "POST", { base_tree, tree });
    const commit = await this.api("git/commits", "POST", {
      message: "Surgical Education Hub • Update academic content",
      tree: next.sha,
      parents: [parent],
    });
    if (parent !== (await this.head())) throw Error("تعارض تحديث الفرع");
    signal.throwIfAborted();
    if (viaPR) {
      await this.api("git/refs", "POST", {
        ref: "refs/heads/surgora-" + commit.sha.slice(0, 12),
        sha: commit.sha,
      });
      return commit.sha;
    }
    await this.api("git/refs/heads/" + this.branch, "PATCH", {
      sha: commit.sha,
      force: false,
    });
    this.sha = commit.sha;
    this.tree = next.sha;
    return commit.sha;
  }
}
