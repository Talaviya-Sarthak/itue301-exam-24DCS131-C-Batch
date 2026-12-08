const parseMidnightUTC = (input) => {
  if (typeof input !== 'string' && !(input instanceof Date)) {
    return null;
  }

  let year, month, day;
  if (typeof input === 'string') {
    const dateString = input.trim();
    const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.+)?$/);
    if (!match || (dateString.length > 10 && Number.isNaN(Date.parse(dateString)))) {
      return null;
    }
    year = Number(match[1]);
    month = Number(match[2]) - 1;
    day = Number(match[3]);
  } else {
    if (Number.isNaN(input.getTime())) return null;
    year = input.getUTCFullYear();
    month = input.getUTCMonth();
    day = input.getUTCDate();
  }

  const utcDate = new Date(Date.UTC(year, month, day));
  if (
    Number.isNaN(utcDate.getTime()) ||
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }
  return utcDate;
};

module.exports = parseMidnightUTC;
