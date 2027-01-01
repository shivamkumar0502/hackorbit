// Turns what the member typed or ticked into the value sent to the API; undefined means not answered.
const toAnswer = (q, value) => q.type === 'nat' ? (String(value ?? '').trim() === '' || !Number.isFinite(Number(value)) ? undefined : Number(value)) : q.type === 'msq' ? (value?.length ? value : undefined) : value;
export default toAnswer;
