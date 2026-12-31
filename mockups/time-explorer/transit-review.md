# Can I tell when Saturn squares my Midheaven and what that means?

## Comparison · 1 January 2027

The supplied SkyStudio Day Dashboard shows Saturn square Midheaven in the active list, a distance from exactness and a future date. Its Side view marks the pass on the curve. The screenshots establish appearance only. They do not establish what selecting a row does, which tolerance is used, or whether SkyStudio explains the transit. No matching SkyStudio tab was available for a comparison with the synthetic chart.

## Reproduction in NatalView

Use the built-in synthetic sample, tropical Placidus. Select 15 March 2026 UTC and a one-year span. Look for Saturn square Midheaven in the exact transit list. The practical question for a reader is whether a single date describes the whole period. Compare the three passes, then go back to the date you started from.

The V89 list at 7c24e67 jumps to each exact time but leaves the reader to infer the significance of the angle and the duration of the contact. Dashboard to Timing carried the selected contact, but returning to Explorer lost it. For a second check, begin at 2 May 2026 at noon UTC. The active Dashboard row should retain that moment. The upcoming row should take you to 4 May at 02:27 UTC.

## Reference calculation

Use the sample's natal Midheaven as the fixed longitude. Sample the shortest angular distance from moving Saturn every six hours from 2025 through 2028. Bracket crossings of 87°, 90° and 93°, then bisect each bracket 24 times. This checks the Explorer's 3° tolerance independently of its event finder. Both calculations use Swiss Ephemeris, so this is not an independent ephemeris comparison. Times below use the containing UTC minute.

| Enters tolerance | Exact | Leaves tolerance |
| --- | --- | --- |
| 8 Apr 2026 15:14 | 4 May 2026 02:27 | 4 Jun 2026 00:05 |
| 19 Sep 2026 00:54 | 28 Oct 2026 19:16 and 22 Jan 2027 01:01 | 23 Feb 2027 17:51 |

The three exact times match the original chart list. A second exact pass in the same interval does not require a second entry. This check does not establish how the reader interprets the result. Comprehension with first-time and experienced users remains unverified.

## Main chart and Dashboard follow-up

Select an exact transit, then choose Explain transit in the chart guide. The panel separates symbolic interpretation and an optional question from the chart positions, tolerance, motion, UTC times and distances. Select a crossing to preview it and use Return to restore the original minute. Compare other exact passes appears when the search finds an earlier or later occurrence for that planet, angle and natal target outside the current series.

Chrome on the production build showed all seven reference times above and restored 15 March after several previews. Entering via Dashboard and Advanced Timing restored either 2 May at noon or 4 May at 02:27, depending on the row selected. Before refinement the last exit could display 17:50 instead of 17:51 when the search started on a different date. The crossing was 0.1 seconds into the new minute. The solver now refines brackets that straddle a UTC minute.

A Jupiter square in the same one-year list exercised comparison with another cycle and return. A synthetic chart without a birth time omitted angles and withheld the Moon interpretation. A Lahiri chart identified the active zodiac. The English guide was tested at 320 and 1605 CSS pixels, including Wheel in light focus mode on the phone. No real-device or reader testing is implied.

Timing hands off selected, in-range contacts supported by the main chart. The main list follows Jupiter through Pluto against Sun through Saturn and the two angles. Each tool still applies its own tolerances. A selected contact can fall outside the Explorer tolerance. Other planets, non-transit methods and unsupported points do not receive this explanation through that route.

## Frozen workflow checks

In Chrome, hover over a Side chart dot for Saturn square natal Midheaven and select it. Repeat with the May dot on the timeline and the keyboard-accessible exact list. Each opens the same contact via Explain transit. Next exact reaches 28 October from 4 May. Previous exact goes back to May. Return restores 15 March.

On 2 May, open Dashboard, select the active Saturn square MC row, then return from Advanced Timing to Time Explorer. Compare the 3° Explorer window above with the 1° Timing window. The same independent six-hour bracketing and bisection at 89° and 91° gives these UTC intervals. The comparison is temporary.

| Enters | Exact | Leaves |
| --- | --- | --- |
| 25 Apr 2026 07:02 | 4 May 02:27 | 13 May 10:26 |
| 14 Oct 2026 21:38 | 28 Oct 19:16 | 15 Nov 18:50 |
| 4 Jan 2027 21:48 | 22 Jan 01:01 | 3 Feb 13:12 |

Chrome matched all nine displayed minutes. Switching back restored all seven original rows. With a custom 5° square on 1 April 2026 at noon the contact is outside 3°. Opening it from Timing now starts at 5° with seven rows and Next exact available. Switching to 3° explains why this moment falls outside the interval.

### Accuracy audit

For the synthetic noon UTC sample on 1 January 2000, hold the tropical natal Midheaven fixed and repeat the 13 distinct crossings at 87°, 89°, 90°, 91° and 93°. With the same Midheaven, swe3wasm 3.2.0 and swisseph-wasm 0.1.0 agreed within 0.81 seconds. They share the Swiss calculation family. The app suite also compares positions with 108 stored JPL Horizons fixtures, which do not directly cover these crossing times.

For a separate model, use Astronomy Engine 2.1.19 apparent sidereal time plus sample longitude and true obliquity to derive the Midheaven. Its longitude differed by 0.094 arcseconds or less. Convert the aberration-corrected geocentric Saturn vector to ecliptic longitude, then bisect each bracket within one day either side of the Swiss crossing. Absolute time differences ranged from about 25 to 93 minutes. Slow motion amplifies small position differences. The displayed minutes reproduce the configured Swiss method. Independent minute-level agreement remains unverified.
