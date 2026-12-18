# achievements memory
- 2026-12-18 Events are loose `{type, ...}`; matchers use `where` exact fields + `amountKey`; keep ctx as callbacks so the module imports core only.
- 2026-12-18 Fish/ore ids are per-item, so count goals match one item id (shrimp, copper); 'any fish' needs an app-level event. Prayer goals live under category 'skills' (no prayer category). Tests: derive realistic events from each def's matcher.
