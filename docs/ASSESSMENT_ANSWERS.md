# CodeCraftHub — final assessment answer sheet (corrected)

Answers corrected against the grader's rubric feedback. Every snippet is copied verbatim from
[`public/index.html`](../public/index.html), and the dashboard was re-tested after the changes.

Paste **only the code block** for each question — no extra prose.

---

## Question 1 — Updated `<title>` tag  ✅ (exact required wording)

```html
<title>CodeCraftHub: Your Learning Management Platform</title>
```

- Location: `public/index.html`, line 6.
- Why it failed before: the title text was “CodeCraftHub - Learning Dashboard”. The required
  wording is **`CodeCraftHub: Your Learning Management Platform`** (colon, not dash).

---

## Question 2 — Updated `.btn-primary` styling  ✅ (`background: #8B5CF6`)

```css
.btn-primary {
  background: #8B5CF6;
  color: #ffffff;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 10px 22px rgba(139, 92, 246, 0.32);
}

.btn-primary:hover {
  background: #7C3AED;
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(139, 92, 246, 0.45);
}
```

- Why it failed before: the background was a `linear-gradient(...)`; the rubric requires the flat
  hex `#8B5CF6`.

---

## Question 3 — Updated `.btn-success` styling  ✅ (`background: #F59E0B`)

```css
.btn-success {
  background: #F59E0B;
  color: #ffffff;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 10px 22px rgba(245, 158, 11, 0.32);
}

.btn-success:hover {
  background: #D97706;
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(245, 158, 11, 0.45);
}
```

- Why it failed before: the background was a green `linear-gradient(...)`; the rubric requires the
  amber hex `#F59E0B`. (Note: despite the class name, this lab styles *success* as amber.)

---

## Question 4 — Updated delete button code  ✅ (`onclick="handleDelete(...)"` + label “Remove”)

```html
<button class="btn btn-danger btn-sm" onclick="handleDelete(this)" data-action="delete">Remove</button>
```

Template-literal variant (if your lab builds rows inside a JS template string with the course id
available) — also valid:

```js
`<button class="btn btn-danger btn-sm" onclick="handleDelete('${course.id}')">Remove</button>`
```

The handler the button calls:

```js
async function handleDelete(courseOrButton) {
  let course = courseOrButton;
  if (courseOrButton instanceof Element) {
    const row = courseOrButton.closest("tr");
    course = row ? courses.find((c) => c.id === row.getAttribute("data-id")) : null;
  }
  if (!course) return;
  if (!window.confirm('Remove "' + course.name + '"? This cannot be undone.')) return;

  try {
    await api("/api/courses/" + encodeURIComponent(course.id), { method: "DELETE" });
    toast('Removed "' + course.name + '".', "ok");
    await load({ silent: true });
  } catch (err) {
    toast(err.message, "err");
  }
}

window.handleDelete = handleDelete; // so href/onclick in markup can resolve it
```

- Why it failed before: the button had no `onclick` handler, the label said “Delete”, and the
  handler was called `removeCourse`.

---

## Summary of the four fixes

| Q | Required by rubric | Old answer | Corrected |
|---|--------------------|-----------|-----------|
| 1 | Exact title text | `CodeCraftHub - Learning Dashboard` | `CodeCraftHub: Your Learning Management Platform` |
| 2 | `background: #8B5CF6` | purple gradient | flat `#8B5CF6` |
| 3 | `background: #F59E0B` | green gradient | flat `#F59E0B` |
| 4 | `onclick="handleDelete(...)"` + “Remove” | no onclick, “Delete”, `removeCourse` | `onclick="handleDelete(this)"`, “Remove”, `handleDelete()` |

## Verification after the changes

- `node --check` on the extracted `<script>` block → OK.
- Headless DOM run against the live API: list → create → edit → search/filter → **Remove**
  (clicking the real button, exercising the inline `onclick`) all succeeded, no console errors.
- `npm test` → 16/16 pass. `npm run test:api` → 11/11 pass.
