# Recap — AI-Powered LinkedIn Post Generator
## Technical Design & Implementation Documentation

**Project:** Recap  
**Module:** LinkedIn Post Generator  
**Platform:** Chrome Extension (Manifest V3)  
**Frontend:** React  
**Build:** Webpack  
**Target environment:** Chrome browser, systems with 8 GB RAM  
**Design philosophy:** Lightweight, API-based GenAI with minimal local resource consumption.

---

## 1. Objective

Add a GenAI-powered LinkedIn Post Generator to Recap.

The feature should generate professional, technically accurate LinkedIn posts based on a user's accepted LeetCode solutions.

The generated content should communicate:
- The problem solved.
- The algorithm and approach used.
- Time and space complexity.
- Key learning or insight.
- Relevant hashtags.

Users should be able to edit, regenerate and copy the generated post.

The feature must integrate with Recap's existing functionality without significantly increasing extension size or memory consumption.

## 2. Core Design Decisions

The following decisions are mandatory design constraints.

| Component | Decision |
|---|---|
| AI inference | Remote LLM API |
| Local LLM | Not permitted |
| Frontend | Existing React application |
| Extension architecture | Manifest V3 |
| Bundler | Existing Webpack |
| Backend | Optional lightweight serverless/API layer |
| Local database | Avoid adding one |
| State management | Existing React state |
| Content storage | Browser storage only when necessary |
| Dependencies | Prefer existing dependencies |
| Model downloads | Not permitted |

**Important:** Do not load, download or execute large language models inside Chrome.

The extension should only prepare the prompt, send a request to the AI provider and display the response.

This keeps local RAM consumption low.

## 3. Functional Requirements

### FR-01: Generate LinkedIn Post

The extension must provide a Generate LinkedIn Post option after a LeetCode solution is accepted.

Input context:
- Problem title.
- Problem difficulty.
- Problem URL.
- Accepted solution source code.
- Programming language.
- Algorithm/topic tags.
- Predicted algorithm (if available).
- Predicted time complexity (if available).
- Predicted space complexity (if available).

Only include fields that are available and verified.

### FR-02: Writing Styles

Initially support three styles:

1. Professional: Formal and technically focused.
2. Conversational: Natural, personal and engaging.
3. Technical: Emphasis on algorithms, complexity and problem-solving insights.

Do not introduce unnecessary style options in the first version.

### FR-03: Generated Post Structure

The generated post should follow this structure:

1. An engaging opening.
2. Problem-solving context.
3. Approach and algorithm.
4. Time and space complexity.
5. Key takeaway.
6. Relevant hashtags.

The output should sound like a real developer sharing a learning experience.

Avoid exaggerated achievements, fake claims, excessive emojis and generic motivational language.

### FR-04: Editing and Copying

Users must be able to:

- Preview generated content.
- Edit the generated text.
- Regenerate the post.
- Copy the post to the clipboard.
- Choose another writing style.

Do not automatically publish anything to LinkedIn.

Publishing can be considered separately after reviewing LinkedIn API permissions and policies.

### FR-05: Error Handling

Handle:
- Missing API configuration.
- Network failures.
- API rate limits.
- Invalid responses.
- Request timeouts.
- Provider errors.

Display useful error messages without crashing the extension.

## 4. System Architecture

Use the following lightweight architecture:

```text
       LeetCode
           |
           v
    Accepted Solution
           |
           v
    Recap Chrome Extension
           |
           v
     Context Builder
           |
           v
   Prompt Template Builder
           |
           v
     Lightweight API
           |
           v
       LLM Provider
           |
           v
   Structured Text Response
           |
           v
     LinkedIn Post Editor
           |
           v
       Copy to Clipboard
```

### Component responsibilities

**A. Context Builder**

Collect the available problem information and solution metadata.

Do not unnecessarily duplicate large solution objects in memory.

**B. Prompt Builder**

Construct a compact prompt from the collected context.

Avoid repeatedly sending unnecessary instructions or large conversation histories.

**C. API Client**

Handle the API request, timeout, response parsing and errors.

**D. Post Editor**

Display the result in a lightweight React component.

Allow editing without requiring another API call.

## 5. GenAI Model Selection

Use an external LLM API rather than hosting a model locally.

The provider should support:
- Text generation.
- Reasonable token limits.
- Low-latency responses.
- Structured output or predictable text responses.
- Usage limits and cost monitoring.

Keep the provider configurable through an abstraction:

```javascript
async function generateLinkedInPost(context, style) {
    // Build compact prompt
    // Send request to configured provider
    // Validate response
    // Return generated post
}
```

Do not couple the UI directly to a specific AI provider.

This allows switching providers without rewriting the extension.

**Resource constraint:** All inference must happen remotely. Do not install PyTorch, Transformers, ONNX Runtime or other ML inference frameworks for this feature.

## 6. Prompt Engineering

Use a reusable system instruction:

```text
You are a technical writing assistant for software developers.

Generate an authentic LinkedIn post based on
the supplied coding problem and accepted solution.

Requirements:
1. Be technically accurate.
2. Explain the approach clearly.
3. Include time and space complexity only
   when supplied or verified.
4. Do not invent achievements or benchmarks.
5. Avoid generic motivational language.
6. Use natural professional language.
7. Avoid excessive emojis.
8. Do not claim that the user built something
   they did not build.

Return only the LinkedIn post.
```

Pass the following compact context:

```json
{
  "problem": "Two Sum",
  "difficulty": "Easy",
  "language": "Python",
  "algorithm": "Hash Map",
  "time_complexity": "O(n)",
  "space_complexity": "O(n)",
  "style": "Professional",
  "learning": "Using a hash map reduces repeated searching."
}
```

The example is illustrative.

The actual context must come from the accepted solution and verified metadata.

## 7. Resource Optimization

This feature must not noticeably increase Chrome's memory consumption.

Follow these rules:

1. Never load an LLM locally.
2. Never maintain a background polling process.
3. Trigger generation only after explicit user interaction.
4. Do not preload AI libraries.
5. Do not introduce unnecess# Recap — AI-Powered LinkedIn Post Generator
## Technical Design & Implementation Documentation

**Project:** Recap  
**Module:** LinkedIn Post Generator  
**Platform:** Chrome Extension (Manifest V3)  
**Frontend:** React  
**Build:** Webpack  
**Target environment:** Chrome browser, systems with 8 GB RAM  
**Design philosophy:** Lightweight, API-based GenAI with minimal local resource consumption.

---

## 1. Objective

Add a GenAI-powered LinkedIn Post Generator to Recap.

The feature should generate professional, technically accurate LinkedIn posts based on a user's accepted LeetCode solutions.

The generated content should communicate:
- The problem solved.
- The algorithm and approach used.
- Time and space complexity.
- Key learning or insight.
- Relevant hashtags.

Users should be able to edit, regenerate and copy the generated post.

The feature must integrate with Recap's existing functionality without significantly increasing extension size or memory consumption.

## 2. Core Design Decisions

The following decisions are mandatory design constraints.

| Component | Decision |
|---|---|
| AI inference | Remote LLM API |
| Local LLM | Not permitted |
| Frontend | Existing React application |
| Extension architecture | Manifest V3 |
| Bundler | Existing Webpack |
| Backend | Optional lightweight serverless/API layer |
| Local database | Avoid adding one |
| State management | Existing React state |
| Content storage | Browser storage only when necessary |
| Dependencies | Prefer existing dependencies |
| Model downloads | Not permitted |

**Important:** Do not load, download or execute large language models inside Chrome.

The extension should only prepare the prompt, send a request to the AI provider and display the response.

This keeps local RAM consumption low.

## 3. Functional Requirements

### FR-01: Generate LinkedIn Post

The extension must provide a Generate LinkedIn Post option after a LeetCode solution is accepted.

Input context:
- Problem title.
- Problem difficulty.
- Problem URL.
- Accepted solution source code.
- Programming language.
- Algorithm/topic tags.
- Predicted algorithm (if available).
- Predicted time complexity (if available).
- Predicted space complexity (if available).

Only include fields that are available and verified.

### FR-02: Writing Styles

Initially support three styles:

1. Professional: Formal and technically focused.
2. Conversational: Natural, personal and engaging.
3. Technical: Emphasis on algorithms, complexity and problem-solving insights.

Do not introduce unnecessary style options in the first version.

### FR-03: Generated Post Structure

The generated post should follow this structure:

1. An engaging opening.
2. Problem-solving context.
3. Approach and algorithm.
4. Time and space complexity.
5. Key takeaway.
6. Relevant hashtags.

The output should sound like a real developer sharing a learning experience.

Avoid exaggerated achievements, fake claims, excessive emojis and generic motivational language.

### FR-04: Editing and Copying

Users must be able to:

- Preview generated content.
- Edit the generated text.
- Regenerate the post.
- Copy the post to the clipboard.
- Choose another writing style.

Do not automatically publish anything to LinkedIn.

Publishing can be considered separately after reviewing LinkedIn API permissions and policies.

### FR-05: Error Handling

Handle:
- Missing API configuration.
- Network failures.
- API rate limits.
- Invalid responses.
- Request timeouts.
- Provider errors.

Display useful error messages without crashing the extension.

## 4. System Architecture

Use the following lightweight architecture:

```text
       LeetCode
           |
           v
    Accepted Solution
           |
           v
    Recap Chrome Extension
           |
           v
     Context Builder
           |
           v
   Prompt Template Builder
           |
           v
     Lightweight API
           |
           v
       LLM Provider
           |
           v
   Structured Text Response
           |
           v
     LinkedIn Post Editor
           |
           v
       Copy to Clipboard
```

### Component responsibilities

**A. Context Builder**

Collect the available problem information and solution metadata.

Do not unnecessarily duplicate large solution objects in memory.

**B. Prompt Builder**

Construct a compact prompt from the collected context.

Avoid repeatedly sending unnecessary instructions or large conversation histories.

**C. API Client**

Handle the API request, timeout, response parsing and errors.

**D. Post Editor**

Display the result in a lightweight React component.

Allow editing without requiring another API call.

## 5. GenAI Model Selection

Use an external LLM API rather than hosting a model locally.

The provider should support:
- Text generation.
- Reasonable token limits.
- Low-latency responses.
- Structured output or predictable text responses.
- Usage limits and cost monitoring.

Keep the provider configurable through an abstraction:

```javascript
async function generateLinkedInPost(context, style) {
    // Build compact prompt
    // Send request to configured provider
    // Validate response
    // Return generated post
}
```

Do not couple the UI directly to a specific AI provider.

This allows switching providers without rewriting the extension.

**Resource constraint:** All inference must happen remotely. Do not install PyTorch, Transformers, ONNX Runtime or other ML inference frameworks for this feature.

## 6. Prompt Engineering

Use a reusable system instruction:

```text
You are a technical writing assistant for software developers.

Generate an authentic LinkedIn post based on
the supplied coding problem and accepted solution.

Requirements:
1. Be technically accurate.
2. Explain the approach clearly.
3. Include time and space complexity only
   when supplied or verified.
4. Do not invent achievements or benchmarks.
5. Avoid generic motivational language.
6. Use natural professional language.
7. Avoid excessive emojis.
8. Do not claim that the user built something
   they did not build.

Return only the LinkedIn post.
```

Pass the following compact context:

```json
{
  "problem": "Two Sum",
  "difficulty": "Easy",
  "language": "Python",
  "algorithm": "Hash Map",
  "time_complexity": "O(n)",
  "space_complexity": "O(n)",
  "style": "Professional",
  "learning": "Using a hash map reduces repeated searching."
}
```

The example is illustrative.

The actual context must come from the accepted solution and verified metadata.

## 7. Resource Optimization

This feature must not noticeably increase Chrome's memory consumption.

Follow these rules:

1. Never load an LLM locally.
2. Never maintain a background polling process.
3. Trigger generation only after explicit user interaction.
4. Do not preload AI libraries.
5. Do not introduce unnecessary state-management libraries.
6. Do not cache complete prompts or source code unnecessarily.
7. Keep only one generation request active per problem.
8. Abort or ignore obsolete requests when the user changes problems.
9. Limit prompt and response token sizes.
10. Release temporary references after generation.

Use Chrome's existing service worker and React infrastructure where appropriate.

Do not keep the service worker alive artificially.

### Suggested limits

| Parameter | Initial target |
|---|---|
| Concurrent generation requests | 1 |
| Maximum generated post | 1,500 characters |
| Output token budget | Approximately 400 tokens |
| Local model size | 0 MB |
| Additional inference runtime | None |
| Generation trigger | User initiated |
| Local persistent AI cache | None initially |

These are initial engineering targets, not measured guarantees.

## 8. Security and Privacy

Security requirements:

- Never hardcode private API keys in extension JavaScript.
- Never commit API credentials to GitHub.
- Use a lightweight backend or serverless proxy to protect provider credentials.
- Validate request payloads.
- Apply rate limiting.
- Avoid logging complete source code or API credentials.
- Send only the minimum information necessary.
- Inform users before transmitting their code to an external AI provider.
- Provide a way to disable the feature.

If a backend is used, keep it stateless wherever possible.

## 9. User Interface

Add a small section to the existing Recap interface:

```text
---------------------------------
          RECAP
---------------------------------

  Problem: Two Sum
  Difficulty: Easy

  [ Generate LinkedIn Post ]

---------------------------------
  Writing Style

  [ Professional v ]

---------------------------------

  Generated Post

  [ Editable text area       ]

  [ Regenerate ] [ Copy Post ]

---------------------------------
```

Keep the UI consistent with Recap's existing design.

Avoid introducing a separate dashboard or complex navigation system.

## 10. Suggested Project Structure

Follow the existing repository structure.

A possible modular organization:

```text
src/
  features/
    linkedin/
      components/
        LinkedInGenerator.jsx
        PostEditor.jsx

      services/
        aiClient.js

      utils/
        promptBuilder.js
        responseValidator.js

      constants/
        prompts.js
```

Integrate these modules into the existing application instead of restructuring unrelated parts.

## 11. Testing Requirements

### Functional tests
- Generate a post from an accepted solution.
- Test all three writing styles.
- Verify editing and clipboard functionality.
- Verify regeneration.
- Handle missing problem metadata.

### API tests
- Successful generation.
- Invalid response.
- Timeout.
- Rate limiting.
- Network disconnection.
- Missing API configuration.

### Resource tests
- Measure extension bundle-size increase.
- Check memory usage before and after generation.
- Verify no background polling.
- Verify no local model downloads.
- Check for memory leaks after repeated generation.

### Quality tests
- Check algorithm correctness.
- Check complexity accuracy.
- Check for fabricated claims.
- Evaluate writing quality and relevance.

## 12. Implementation Phases

**Phase 1 — UI**
- Add LinkedIn Generator interface.
- Add writing-style selection.
- Add editable post area.
- Add clipboard functionality.
- Use mock responses.

**Phase 2 — GenAI integration**
- Implement prompt builder.
- Implement provider abstraction.
- Add secure API integration.
- Add response validation.

**Phase 3 — Recap integration**
- Connect accepted LeetCode solutions.
- Integrate problem metadata.
- Integrate verified algorithm and complexity predictions when available.

**Phase 4 — Optimization**
- Reduce unnecessary dependencies.
- Measure bundle-size changes.
- Test browser memory consumption.
- Implement timeout and error handling.

**Phase 5 — Release**
- Test on a clean Chrome profile.
- Update documentation.
- Update version number.
- Publish the feature.

## 13. Definition of Done

The feature is complete when:

- [ ] Users can generate LinkedIn posts from accepted solutions.
- [ ] Three writing styles work.
- [ ] Generated posts are editable.
- [ ] Copy-to-clipboard works.
- [ ] Algorithm and complexity information is accurate or appropriately qualified.
- [ ] API credentials are protected.
- [ ] Errors are handled gracefully.
- [ ] No local model is loaded.
- [ ] No unnecessary background activity is introduced.
- [ ] Memory and bundle-size impact are measured.
- [ ] Existing Recap features continue working.

---

## Final Engineering Principle

Recap is primarily a lightweight Chrome extension, not a locally hosted AI platform.

The LinkedIn Generator must use remote inference, compact prompts, minimal dependencies and user-triggered execution.

The goal is to add useful GenAI functionality without compromising the speed, simplicity, privacy or resource efficiency of the existing extension.ary state-management libraries.
6. Do not cache complete prompts or source code unnecessarily.
7. Keep only one generation request active per problem.
8. Abort or ignore obsolete requests when the user changes problems.
9. Limit prompt and response token sizes.
10. Release temporary references after generation.

Use Chrome's existing service worker and React infrastructure where appropriate.

Do not keep the service worker alive artificially.

### Suggested limits

| Parameter | Initial target |
|---|---|
| Concurrent generation requests | 1 |
| Maximum generated post | 1,500 characters |
| Output token budget | Approximately 400 tokens |
| Local model size | 0 MB |
| Additional inference runtime | None |
| Generation trigger | User initiated |
| Local persistent AI cache | None initially |

These are initial engineering targets, not measured guarantees.

## 8. Security and Privacy

Security requirements:

- Never hardcode private API keys in extension JavaScript.
- Never commit API credentials to GitHub.
- Use a lightweight backend or serverless proxy to protect provider credentials.
- Validate request payloads.
- Apply rate limiting.
- Avoid logging complete source code or API credentials.
- Send only the minimum information necessary.
- Inform users before transmitting their code to an external AI provider.
- Provide a way to disable the feature.

If a backend is used, keep it stateless wherever possible.

## 9. User Interface

Add a small section to the existing Recap interface:

```text
---------------------------------
          RECAP
---------------------------------

  Problem: Two Sum
  Difficulty: Easy

  [ Generate LinkedIn Post ]

---------------------------------
  Writing Style

  [ Professional v ]

---------------------------------

  Generated Post

  [ Editable text area       ]

  [ Regenerate ] [ Copy Post ]

---------------------------------
```

Keep the UI consistent with Recap's existing design.

Avoid introducing a separate dashboard or complex navigation system.

## 10. Suggested Project Structure

Follow the existing repository structure.

A possible modular organization:

```text
src/
  features/
    linkedin/
      components/
        LinkedInGenerator.jsx
        PostEditor.jsx

      services/
        aiClient.js

      utils/
        promptBuilder.js
        responseValidator.js

      constants/
        prompts.js
```

Integrate these modules into the existing application instead of restructuring unrelated parts.

## 11. Testing Requirements

### Functional tests
- Generate a post from an accepted solution.
- Test all three writing styles.
- Verify editing and clipboard functionality.
- Verify regeneration.
- Handle missing problem metadata.

### API tests
- Successful generation.
- Invalid response.
- Timeout.
- Rate limiting.
- Network disconnection.
- Missing API configuration.

### Resource tests
- Measure extension bundle-size increase.
- Check memory usage before and after generation.
- Verify no background polling.
- Verify no local model downloads.
- Check for memory leaks after repeated generation.

### Quality tests
- Check algorithm correctness.
- Check complexity accuracy.
- Check for fabricated claims.
- Evaluate writing quality and relevance.

## 12. Implementation Phases

**Phase 1 — UI**
- Add LinkedIn Generator interface.
- Add writing-style selection.
- Add editable post area.
- Add clipboard functionality.
- Use mock responses.

**Phase 2 — GenAI integration**
- Implement prompt builder.
- Implement provider abstraction.
- Add secure API integration.
- Add response validation.

**Phase 3 — Recap integration**
- Connect accepted LeetCode solutions.
- Integrate problem metadata.
- Integrate verified algorithm and complexity predictions when available.

**Phase 4 — Optimization**
- Reduce unnecessary dependencies.
- Measure bundle-size changes.
- Test browser memory consumption.
- Implement timeout and error handling.

**Phase 5 — Release**
- Test on a clean Chrome profile.
- Update documentation.
- Update version number.
- Publish the feature.

## 13. Definition of Done

The feature is complete when:

- [ ] Users can generate LinkedIn posts from accepted solutions.
- [ ] Three writing styles work.
- [ ] Generated posts are editable.
- [ ] Copy-to-clipboard works.
- [ ] Algorithm and complexity information is accurate or appropriately qualified.
- [ ] API credentials are protected.
- [ ] Errors are handled gracefully.
- [ ] No local model is loaded.
- [ ] No unnecessary background activity is introduced.
- [ ] Memory and bundle-size impact are measured.
- [ ] Existing Recap features continue working.

---

## Final Engineering Principle

Recap is primarily a lightweight Chrome extension, not a locally hosted AI platform.

The LinkedIn Generator must use remote inference, compact prompts, minimal dependencies and user-triggered execution.

The goal is to add useful GenAI functionality without compromising the speed, simplicity, privacy or resource efficiency of the existing extension.