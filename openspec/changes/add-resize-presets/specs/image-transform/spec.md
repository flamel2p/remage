## ADDED Requirements

### Requirement: Resize offers resolution presets with an orientation swap
When resize is enabled, the system SHALL offer 1K, 1.5K, 2K and 4K presets that
set a 4:3 bounding box with a long edge of 1,024, 1,536, 2,048 or 4,096 pixels
respectively, and SHALL turn on aspect-ratio locking so the box is a no-crop
containing box. The system SHALL offer Landscape and Portrait choices that place
the long edge on width or height and SHALL swap the entered width and height
when the orientation changes. A preset SHALL be shown as selected only while the
entered dimensions equal its box in either orientation. Presets SHALL not bypass
dimension validation, enlargement settings or platform output limits.

#### Scenario: Apply a portrait 2K preset to a 3:4 photo
- **WHEN** a user selects Portrait and 2K and processes a 3,072 × 4,096 photo
- **THEN** the entered bounds are 1,536 × 2,048 and the result is 1,536 × 2,048 without cropping

#### Scenario: Swap orientation after choosing a preset
- **WHEN** a user selects 4K in Landscape and then chooses Portrait
- **THEN** width and height change from 4,096 × 3,072 to 3,072 × 4,096 and 4K stays selected

#### Scenario: Enter a custom dimension
- **WHEN** a user edits a dimension so it no longer matches any preset box
- **THEN** no preset is shown as selected and the custom bounds are used
