/**
 * Get the longest word from each object in an array of objects with a "name" field.
 * @param data - Array of objects with a `name` string property
 * @returns Array of longest words from each name
 * @example getLongestWord([{ name: 'John Doe' }, { name: 'Jane Smith' }])
 */
const getLongestWord = (data: { name: string }[]): string[] => {
    return data.map(item => {
        const words = item.name.split(' ');
        words.sort((a, b) => b.length - a.length);
        return words[0];
    });
}

const customFunctions = {
    getLongestWord,
}

export default customFunctions;
