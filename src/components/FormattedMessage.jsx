import React from 'react';

const FormattedMessage = ({ content }) => {
    // Function to parse and format the message content
    const parseContent = (text) => {
        // Try different section patterns
        let sections = [];
        let intro = text;

        // Pattern 1: ### 1. **Title**
        const pattern1Regex = /### \d+\. \*\*(.*?)\*\*/g;
        const pattern1Matches = [...text.matchAll(pattern1Regex)];

        if (pattern1Matches.length > 0) {
            // Get intro (everything before first match)
            intro = text.substring(0, pattern1Matches[0].index).trim();

            // Parse sections
            pattern1Matches.forEach((match, index) => {
                const title = match[1];
                const startIndex = match.index + match[0].length;
                const endIndex = index < pattern1Matches.length - 1
                    ? pattern1Matches[index + 1].index
                    : text.length;
                const content = text.substring(startIndex, endIndex).trim();

                if (title && content) {
                    sections.push({ title, content });
                }
            });
        }

        // Pattern 2: ### **Title** (only if no sections found)
        if (sections.length === 0) {
            const pattern2Regex = /### \*\*(.*?)\*\*/g;
            const pattern2Matches = [...text.matchAll(pattern2Regex)];

            if (pattern2Matches.length > 0) {
                intro = text.substring(0, pattern2Matches[0].index).trim();

                pattern2Matches.forEach((match, index) => {
                    const title = match[1];
                    const startIndex = match.index + match[0].length;
                    const endIndex = index < pattern2Matches.length - 1
                        ? pattern2Matches[index + 1].index
                        : text.length;
                    const content = text.substring(startIndex, endIndex).trim();

                    if (title && content) {
                        sections.push({ title, content });
                    }
                });
            }
        }

        // Pattern 3: ## Title (only if no sections found)
        if (sections.length === 0) {
            const pattern3Regex = /## (.*?)(?=\n|$)/gm;
            const pattern3Matches = [...text.matchAll(pattern3Regex)];

            if (pattern3Matches.length > 0) {
                intro = text.substring(0, pattern3Matches[0].index).trim();

                pattern3Matches.forEach((match, index) => {
                    const title = match[1];
                    const startIndex = match.index + match[0].length;
                    const endIndex = index < pattern3Matches.length - 1
                        ? pattern3Matches[index + 1].index
                        : text.length;
                    const content = text.substring(startIndex, endIndex).trim();

                    if (title && content) {
                        sections.push({ title, content });
                    }
                });
            }
        }

        return { intro, sections };
    };

    // Function to parse subsections within a section
    const parseSubsections = (content) => {
        const lines = content.split('\n').filter(line => line.trim());
        const subsections = [];
        let currentSubsection = null;

        lines.forEach(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('- **') && trimmed.includes(':**')) {
                // New subsection
                const match = trimmed.match(/- \*\*(.*?):\*\*(.*)/);
                if (match) {
                    if (currentSubsection) {
                        subsections.push(currentSubsection);
                    }
                    currentSubsection = {
                        title: match[1].trim(),
                        content: [match[2].trim()]
                    };
                }
            } else if (trimmed.startsWith('- ') && currentSubsection) {
                // Continue current subsection
                currentSubsection.content.push(trimmed.substring(2));
            } else if (trimmed && currentSubsection) {
                // Continue current subsection
                currentSubsection.content.push(trimmed);
            } else if (trimmed && !currentSubsection) {
                // Standalone content
                subsections.push({ content: [trimmed] });
            }
        });

        if (currentSubsection) {
            subsections.push(currentSubsection);
        }

        return subsections;
    };

    // Function to format inline text (bold, italic, etc.)
    const formatInlineText = (text) => {
        // Handle **bold** text
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return (
                    <strong key={index} className="font-semibold text-black">
                        {part.slice(2, -2)}
                    </strong>
                );
            }
            return part;
        });
    };

    const { intro, sections } = parseContent(content);


    // Monochrome color schemes for different sections
    const colorSchemes = [
        { bg: 'bg-white', border: 'border-black', text: 'text-black', accent: 'bg-black' },
        { bg: 'bg-gray-50', border: 'border-gray-800', text: 'text-black', accent: 'bg-gray-800' },
        { bg: 'bg-white', border: 'border-gray-900', text: 'text-black', accent: 'bg-gray-900' },
        { bg: 'bg-gray-100', border: 'border-black', text: 'text-black', accent: 'bg-black' },
        { bg: 'bg-white', border: 'border-gray-700', text: 'text-black', accent: 'bg-gray-700' },
        { bg: 'bg-gray-50', border: 'border-black', text: 'text-black', accent: 'bg-black' }
    ];

    return (
        <div className="prose prose-slate max-w-none">
            {/* Introduction */}
            {sections.length > 0 && intro && intro.length > 0 && (
                <div className="mb-6">
                    <p className="text-base leading-relaxed text-black">
                        {formatInlineText(intro)}
                    </p>
                </div>
            )}

            {/* Sections */}
            <div className="space-y-4">
                {sections.map((section, index) => {
                    const colorScheme = colorSchemes[index % colorSchemes.length];
                    const subsections = parseSubsections(section.content);

                    return (
                        <div
                            key={index}
                            className={`${colorScheme.bg} rounded-lg p-4 border-l-4 ${colorScheme.border} border`}
                        >
                            <h3 className={`text-lg font-semibold ${colorScheme.text} mb-3 flex items-center`}>
                                <span className={`w-7 h-7 ${colorScheme.accent} text-white rounded-full flex items-center justify-center text-sm font-bold mr-3`}>
                                    {index + 1}
                                </span>
                                {section.title}
                            </h3>

                            <div className="space-y-3 ml-10">
                                {subsections.map((subsection, subIndex) => (
                                    <div key={subIndex}>
                                        {subsection.title && (
                                            <h4 className="font-medium text-black mb-1">
                                                {subsection.title}:
                                            </h4>
                                        )}
                                        <div className="text-gray-700 space-y-1">
                                            {subsection.content.map((line, lineIndex) => (
                                                <p key={lineIndex} className="text-sm leading-relaxed">
                                                    {formatInlineText(line)}
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Handle simple content without sections */}
            {sections.length === 0 && (
                <div className="text-black leading-relaxed">
                    {content.split('\n').map((line, index) => {
                        const trimmedLine = line.trim();
                        if (!trimmedLine) return null;

                        // Handle different line types
                        if (trimmedLine.startsWith('- ')) {
                            return (
                                <div key={index} className="flex items-start mb-2">
                                    <span className="text-black mr-2 mt-1">•</span>
                                    <span className="text-sm">{formatInlineText(trimmedLine.substring(2))}</span>
                                </div>
                            );
                        } else if (trimmedLine.match(/^\d+\./)) {
                            return (
                                <div key={index} className="flex items-start mb-2">
                                    <span className="text-black mr-2 mt-1 font-medium">{trimmedLine.match(/^\d+\./)[0]}</span>
                                    <span className="text-sm">{formatInlineText(trimmedLine.replace(/^\d+\.\s*/, ''))}</span>
                                </div>
                            );
                        } else {
                            return (
                                <p key={index} className="mb-2 text-sm leading-relaxed">
                                    {formatInlineText(trimmedLine)}
                                </p>
                            );
                        }
                    }).filter(Boolean)}
                </div>
            )}
        </div>
    );
};

export default FormattedMessage;
