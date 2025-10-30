import React from 'react';
import FormattedMessage from './FormattedMessage';

// Test component to preview how messages will look
const MessagePreview = () => {
    const sampleMessage = `Poetry is a literary form that uses aesthetic and rhythmic qualities of language to evoke meaning and emotion. Here are some key aspects of poetry:

### 1. **Structure**
- **Forms:** Poetry can take various forms, including sonnets, haikus, free verse, limericks, and ballads, among others. Each form has its own rules regarding rhyme, meter, and line length.
- **Stanzas:** Poems are often organized into stanzas, similar to paragraphs in prose. The layout can affect the reading experience.

### 2. **Language and Imagery**
- **Figurative Language:** Poets frequently use metaphors, similes, personification, and symbolism to convey deeper meanings and emotions.
- **Imagery:** Vivid and descriptive language engages the senses and paints a picture in the reader's mind.

### 3. **Sound Devices**
- **Rhyme:** The repetition of similar sounds can create rhythm and musicality.
- **Meter:** The pattern of stressed and unstressed syllables determines the poem's rhythm.
- **Alliteration and Assonance:** The repetition of consonant sounds (alliteration) or vowel sounds (assonance) adds to the musical quality of poetry.

### 4. **Themes and Emotions**
Poetry often explores universal themes such as love, nature, death, identity, and the human experience. It can convey a wide range of emotions, from joy to sorrow.

### 5. **Interpretation**
Poetry is often open to interpretation, with different readers finding various meanings based on their perspectives and experiences.

### 6. **Famous Poets**
Some renowned poets include **William Shakespeare**, **Emily Dickinson**, **Robert Frost**, **Langston Hughes**, and **Maya Angelou**, each known for their unique styles and contributions to literature.

If you're interested in a specific type of poetry, poet, or theme, or if you have any particular questions, feel free to ask!`;

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-4">Message Preview</h2>
            <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                <FormattedMessage content={sampleMessage} />
            </div>
        </div>
    );
};

export default MessagePreview;
