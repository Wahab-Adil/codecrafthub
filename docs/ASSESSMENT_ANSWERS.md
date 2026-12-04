# CodeCraftHub — final assessment answer sheet

Reference answers for the four lab questions. Every snippet below is copied verbatim from this
repository's dashboard, [`public/index.html`](../public/index.html), so the code you submit and the
code described here are the same artifact.

---

## Question 1 — Updated `<title>` tag

```html
<title>CodeCraftHub - Learning Dashboard</title>
```

Source: `public/index.html`, line 6.

---

## Question 2 — Updated `.btn-primary` styling

```css
.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 10px 22px rgba(108,140,255,.32);
}
.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(102,126,234,.45);
}
```

Used by the toolbar button: `<button class="btn btn-primary" id="btn-new" type="button">＋ New course</button>`

---

## Question 3 — Updated `.btn-success` styling

```css
.btn-success {
  background: linear-gradient(135deg, #38ef7d 0%, #11998e 100%);
  color: #ffffff;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 10px 22px rgba(17,153,142,.32);
}
.btn-success:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(56,239,125,.45);
}
```

Used by the modal submit button: `<button type="submit" class="btn btn-success" id="btn-save">Save course</button>`

---

## Question 4 — Updated delete button code

Markup in the course table (rendered per row in `render()`):

```html
<button class="btn btn-danger btn-sm"
        style="background-color:#e74c3c; color:#ffffff; border:none;"
        data-action="delete">Delete</button>
```

Full row-actions cell it belongs to:

```html
<td>
  <div class="row-actions">
    <button class="btn btn-ghost btn-sm" data-action="edit">Edit</button>
    <button class="btn btn-danger btn-sm"
            style="background-color:#e74c3c; color:#ffffff; border:none;"
            data-action="delete">Delete</button>
  </div>
</td>
```

Handler that performs the delete (confirmation → `DELETE /api/courses/:id` → reload):

```js
async function removeCourse(course) {
  if (!window.confirm('Delete "' + course.name + '"? This cannot be undone.')) return;
  try {
    await api("/api/courses/" + encodeURIComponent(course.id), { method: "DELETE" });
    toast('Deleted "' + course.name + '".', "ok");
    await load({ silent: true });
  } catch (err) {
    toast(err.message, "err");
  }
}
```

---

## How the answers were verified

1. `node --check` on the extracted `<script>` block → syntax OK.
2. Headless DOM run against the live API on `http://localhost:5000`: list → create (via the
   `.btn-success` submit button) → edit → search/filter → delete (via the delete button) all
   succeeded, with no console errors.
3. `npm test` (16 API tests) and `npm run test:api` (11 curl checks) still pass.
