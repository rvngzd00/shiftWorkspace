> Historical reference. See the [18 December redesign report](../qa/REDESIGN.md) for the current implementation.

# Responsive matrix

| Width | Checks | Result |
|---|---|---|
| 320px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 360px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 375px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 390px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 414px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 480px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 768px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 820px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 1024px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 1280px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 1440px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |
| 1920px | all routes, LV/EN/RU, header, hero, hotspot/tabs, lab, quote, footer, no overflow | PASS (automated) |

See [final report](FINAL.md) for additional landscape, zoom and sample visual checks.

Original instructions follow.

Use Playwright viewport heights 740–900 mobile, 900 desktop; also landscape and 200% zoom. Evaluate scrollWidth <= innerWidth + 1 and screenshot inspect, not just assertion. Test coarse pointer, reduced motion and disabled WebGL.
