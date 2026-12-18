export const findMostDominatedValue = (verificationResult: { value: number | null }[]): number | null => {
    const counts = { 0: 0, 1: 0, 2: 0 };

    verificationResult.forEach(item => {
        if (item.value !== null) {
            counts[item.value as keyof typeof counts]++;
        }
    });

    let mostDominated = null;
    let highestCount = 0;
    let isDraw = false;

    for (const value in counts) {
        if (counts[value as unknown as keyof typeof counts] > highestCount) {
            highestCount = counts[value as unknown as keyof typeof counts];
            mostDominated = Number(value);
            isDraw = false;
        } else if (counts[value as unknown as keyof typeof counts] === highestCount && highestCount > 0) {
            isDraw = true;
        }
    }

    if (isDraw) {
        return null; // or return "draw"
    }

    return mostDominated;
};

export const numberToRoman = (num: number) => {
    const map: { [key: number]: string } = {
        1: 'I',
        2: 'II',
        3: 'III'
    };

    return map[num] || '';
}

