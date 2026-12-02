## ADDED Requirements

### Requirement: Users can discard retained results
The system SHALL let the user remove an individual retained result and SHALL
let the user reset all retained results after an explicit confirmation. A
discarded result SHALL no longer appear in the Results list, Export all, or ZIP
selection. Discarding results SHALL keep the queue, SHALL not modify original
sources, and SHALL not delete files already exported or downloads already
requested. The system SHALL refuse to discard a result while it is exporting or
while a ZIP is being prepared, and SHALL refuse a reset while a batch is active.
A prepared ZIP SHALL be invalidated only when it contains a discarded result.

#### Scenario: Remove one result before exporting
- **WHEN** a user removes one of several completed results and then chooses Export all
- **THEN** only the remaining results are exported and the queue is unchanged

#### Scenario: Reset results after confirmation
- **WHEN** a user chooses Reset and confirms the dialog
- **THEN** the Results list is empty, the queue is unchanged, and previously exported files remain in their destination

#### Scenario: Cancel the reset dialog
- **WHEN** a user chooses Reset and then chooses Keep results or presses Escape
- **THEN** every result remains available and focus returns to the Reset control
