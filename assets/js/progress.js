/* One day's progress, as Daymark counts it: completed / scheduled, from 0 to 1.
   Habits that are resting that day, or not active yet or any more, are left out.
   habit: { days: [0-6, Sunday first], from: first active day, until: day removed } */
(function (root) {
  function isActive(habit, day) {
    return day >= (habit.from || 1) && (habit.until === undefined || day < habit.until);
  }
  function isDue(habit, day, weekday) {
    return isActive(habit, day) && habit.days.indexOf(weekday) > -1;
  }
  // state: "scheduled", "rest" (active habits, none due), "empty" (no active habits) or "future"
  function dayProgress(habits, day, weekday, isDone, today) {
    var active = 0, due = 0, done = 0;
    habits.forEach(function (habit, i) {
      if (!isActive(habit, day)) return;
      active++;
      if (!isDue(habit, day, weekday)) return;
      due++;
      if (isDone(i)) done++;
    });
    var state = day > today ? "future" : due ? "scheduled" : active ? "rest" : "empty";
    return { state: state, done: done, due: due, ratio: state === "scheduled" ? done / due : null };
  }
  var api = { isActive: isActive, isDue: isDue, dayProgress: dayProgress };
  root.DaymarkProgress = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
