# presence-creative.com: website previews

The landing page at presence-creative.com and the two client websites it links to:

| Address        | What                                     |
| -------------- | ---------------------------------------- |
| `/`            | Landing page (this folder's `index.html`) |
| `/spectrum/`   | Spectrum — women's wellness centre        |
| `/vog/`        | VOG — beauty salon                        |

Served by GitHub Pages from the `main` branch. Every site works in English and
Arabic (`/spectrum/ar/`, `/vog/ar/`).

These are review copies: plain files made from the real sites, which live in a
separate repository. The contact forms don't send, and the admin dashboards aren't
here. `robots.txt` and the landing page keep search engines out.

## Updating the sites

In the Spectrum-Website repository, start both sites and make fresh copies:

```bash
node tools/build-review-copies.js "<some folder>"
```

Then replace this repository's `spectrum/` and `vog/` folders with the `site/`
folder of each copy, commit and push. Pages republishes within a minute or two.
