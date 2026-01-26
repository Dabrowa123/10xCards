# View Implementation Plan: Generate Flashcards

## 1. Overview

The Generate Flashcards view allows authenticated users to automatically generate flashcard proposals from a provided text using an AI service. Users can review, edit, approve, or discard these proposals before saving the final selection to their collection. This view streamlines the creation of study materials, addressing user stories `US-003` and `US-004`.

## 2. View Routing

- **Path**: `/generate`
- **Access**: This view must be protected and accessible only to authenticated users. Unauthenticated users should be redirected to the login page.

## 3. Component Structure

The view will be composed of the following React components, organized in a parent-child hierarchy:

```
- GenerateFlashcardsView (Astro Page at `src/pages/generate.astro`)
  - GenerateFlashcardsForm.tsx (Client-side React component)
    - Shadcn/ui `Textarea`
    - Shadcn/ui `Button` (for triggering generation)
    - Inline validation messages
  - FlashcardProposalList.tsx (Client-side React component)
    - Shadcn/ui `Button` (for saving flashcards)
    - FlashcardProposalItem.tsx (Client-side React component)
      - Shadcn/ui `Card`
      - Shadcn/ui `Button` (for approve/edit/discard actions)
    - FlashcardEditModal.tsx (Client-side React component)
      - Shadcn/ui `Dialog`
      - Shadcn/ui `Input` (for front/back editing)
      - Shadcn/ui `Button` (for save/cancel)
```

## 4. Component Details

### GenerateFlashcardsForm

- **Component Description**: A form for users to input text for flashcard generation. It handles user input, validates text length, and communicates the generation status (loading, error).
- **Main Elements**: A `Textarea` for the source text, a `Button` to submit, and a character counter.
- **Handled Interactions**:
  - Typing in the `Textarea` updates the state and character count.
  - Clicking the "Generate Flashcards" button triggers the API call to `POST /api/generations`.
- **Handled Validation**: Displays an inline error if the text length is outside the 1000-10,000 character range.
- **Types**: `CreateGenerationCommand`.
- **Props**:
  - `isLoading: boolean`: To disable the form during generation.
  - `onSubmit: (text: string) => void`: Callback to initiate generation.
  - `error: string | null`: To display API-related errors.

### FlashcardProposalList

- **Component Description**: Displays the list of AI-generated flashcard proposals. It allows users to manage these proposals and save the approved ones.
- **Main Elements**: A list of `FlashcardProposalItem` components and a main "Save Approved Flashcards" button.
- **Handled Interactions**:
  - Clicking "Save Approved Flashcards" triggers the API call to `POST /api/flashcards`.
- **Types**: `FlashcardProposalViewModel[]`, `CreateFlashcardsRequestDTO`.
- **Props**:
  - `proposals: FlashcardProposalViewModel[]`: The list of proposals to display.
  - `onUpdateProposal: (index: number, updatedProposal: FlashcardProposalViewModel) => void`: Callback to update a proposal's state.
  - `onSave: (proposalsToSave: CreateFlashcardCommand[]) => void`: Callback to save the approved flashcards.

### FlashcardProposalItem

- **Component Description**: Represents a single flashcard proposal with its front, back, and action buttons.
- **Main Elements**: A `Card` displaying the `front` and `back` text, and `Button`s for "Approve", "Edit", and "Discard".
- **Handled Interactions**:
  - Clicking "Approve" toggles the `status` to `accepted`.
  - Clicking "Discard" toggles the `status` to `rejected`.
  - Clicking "Edit" opens the `FlashcardEditModal`.
- **Types**: `FlashcardProposalViewModel`.
- **Props**:
  - `proposal: FlashcardProposalViewModel`: The proposal data.
  - `onStatusChange: (newStatus: 'accepted' | 'rejected' | 'pending') => void`: Callback to change the proposal's status.
  - `onEdit: () => void`: Callback to open the edit modal.

### FlashcardEditModal

- **Component Description**: A dialog for editing the `front` and `back` of a flashcard proposal.
- **Main Elements**: A `Dialog` component containing two `Input` fields and Save/Cancel `Button`s.
- **Handled Interactions**:
  - Editing text in the `Input` fields.
  - Clicking "Save" applies the changes and closes the modal.
  - Clicking "Cancel" discards changes and closes the modal.
- **Handled Validation**: Validates that `front` (max 200 chars) and `back` (max 500 chars) are not empty and within length limits.
- **Types**: `FlashcardProposalViewModel`.
- **Props**:
  - `isOpen: boolean`: Controls modal visibility.
  - `proposal: FlashcardProposalViewModel`: The proposal being edited.
  - `onSave: (updatedProposal: FlashcardProposalViewModel) => void`: Callback to save changes.
  - `onClose: () => void`: Callback to close the modal.

## 5. Types

In addition to the DTOs from `src/types.ts` (`CreateGenerationCommand`, `CreateGenerationResponseDTO`, `CreateFlashcardsRequestDTO`), a new ViewModel is required for the view's state management:

```typescript
// To be defined in the main view component or a custom hook
export interface FlashcardProposalViewModel {
  front: string;
  back: string;
  source: "ai-full" | "ai-edited";
  status: "pending" | "accepted" | "rejected";
}
```

- **`FlashcardProposalViewModel`**: Extends the `FlashcardProposalDTO` with a `status` field. This client-side field tracks the user's decision for each proposal (`pending` by default, `accepted` if approved, `rejected` if discarded).

## 6. State Management

State will be managed within a custom React hook, `useFlashcardGenerator`, to encapsulate logic and state variables.

- **State Variables**:
  - `sourceText: string`: Stores the content of the `Textarea`.
  - `proposals: FlashcardProposalViewModel[]`: The list of generated proposals with their current status.
  - `generationId: number | null`: The ID returned from the generation API, needed for saving.
  - `isLoading: boolean`: Tracks the loading state of the API calls.
  - `error: string | null`: Stores error messages from API calls or validation.

- **Custom Hook (`useFlashcardGenerator`)**: This hook will manage the state variables and expose handler functions (`handleTextChange`, `handleGenerate`, `handleUpdateProposal`, `handleSaveFlashcards`) to the components. This centralizes the view's logic, making components cleaner.

## 7. API Integration

- **Generation**: The "Generate Flashcards" button in `GenerateFlashcardsForm` will trigger a `POST` request to `/api/generations`.
  - **Request Body**: `CreateGenerationCommand` (`{ source_text: string }`).
  - **Response Body**: `CreateGenerationResponseDTO`. The `flashcards_proposals` will be mapped to `FlashcardProposalViewModel[]` and stored in the state.
- **Saving**: The "Save Approved Flashcards" button in `FlashcardProposalList` will trigger a `POST` request to `/api/flashcards`.
  - **Request Body**: `CreateFlashcardsRequestDTO`. The hook will filter for proposals with `status: 'accepted'`, map them to `CreateFlashcardCommand[]`, and include the `generation_id`.
  - **Response Body**: `CreateFlashcardsResponseDTO`.

## 8. User Interactions

- **Text Input**: User types in the `Textarea`. A character count provides real-time feedback.
- **Generation**: User clicks "Generate Flashcards". The form is disabled, and a loading indicator (e.g., skeleton components) is shown. On completion, the proposals appear.
- **Proposal Review**: User reviews each proposal and can:
  - **Approve**: Clicks "Approve". The item is visually marked as accepted.
  - **Discard**: Clicks "Discard". The item is visually marked as rejected (e.g., grayed out).
  - **Edit**: Clicks "Edit". A modal opens to modify the text. Saving updates the proposal and marks its `source` as `ai-edited`.
- **Saving Flashcards**: User clicks "Save Approved Flashcards". A confirmation toast is shown on success.

## 9. Conditions and Validation

- **`GenerateFlashcardsForm`**: The "Generate Flashcards" button is disabled if `isLoading` is true or if the text length is not between 1000 and 10,000 characters. An inline message displays the validation error.
- **`FlashcardEditModal`**: The "Save" button is disabled if the `front` or `back` fields are empty or exceed their respective character limits (200 for front, 500 for back). Validation messages are shown below the input fields.
- **`FlashcardProposalList`**: The "Save Approved Flashcards" button is disabled if no flashcards are marked as `accepted`.

## 10. Error Handling

- **API Errors**: If `POST /api/generations` or `POST /api/flashcards` fails, the `error` state in the `useFlashcardGenerator` hook is populated. The error message is displayed in a designated area on the UI (e.g., an `Alert` component).
- **Validation Errors**: Client-side validation provides immediate feedback to the user, preventing invalid API calls.
- **Network Issues**: The UI should handle network failures gracefully, displaying a generic error message and allowing the user to retry the action.
- **Empty State**: If the AI returns no proposals, a message like "No flashcards could be generated from this text. Please try a different text." should be displayed.

## 11. Implementation Steps

1.  **Create the Astro Page**: Create `src/pages/generate.astro` and ensure it's behind the authentication middleware.
2.  **Develop the Custom Hook**: Create `src/components/hooks/useFlashcardGenerator.ts` to manage all state and business logic.
3.  **Build `GenerateFlashcardsForm.tsx`**: Implement the form component, connecting its state and events to the custom hook.
4.  **Build `FlashcardProposalList.tsx`**: Implement the list container, responsible for rendering proposal items and the main save button.
5.  **Build `FlashcardProposalItem.tsx`**: Create the component for a single proposal, including its action buttons.
6.  **Build `FlashcardEditModal.tsx`**: Implement the modal for editing proposals with its own validation logic.
7.  **Assemble the View**: In `generate.astro`, import and render the main React component, passing any necessary server-side props (like the user session).
8.  **Style and Refine**: Apply Tailwind CSS for styling, ensure responsiveness, and add loading indicators (skeletons) and toast notifications for a polished UX.
9.  **Testing**: Manually test all user flows, including valid inputs, validation errors, API errors, and edge cases.
