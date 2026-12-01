import React from "react";
import { useEffect, useRef, useState } from "react";
import './App.css';
import completedEmoji from './assets/fire.gif';
import incompleteEmoji from './assets/1f30a.gif';
import Ane1 from './assets/ane1.png';
import Ane2 from './assets/image 2.jpeg';
import Ane3 from './assets/anime4.jpg';
import Ane4 from './assets/anime5.jpeg';
import Ane5 from './assets/video1.mp4';
import Ane6 from './assets/video2.mp4';
import Ane7 from './assets/video3.mp4';
import { deleteEvidenceFiles, getEvidenceFile, saveEvidenceFiles } from './evidenceStorage.js';

const motivationImages = [
  {
    src: "https://i.pinimg.com/736x/a4/ee/db/a4eedbab86d007f0c5e8791b96b9b9f2.jpg",
    alt: "Boxing illustration with the message Defeat is not the end",
    flipSrc: Ane7,
    flipAlt: "Video 3",
    flipType: "video",
  },
  {
    src: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=500&q=80",
    alt: "Illustration of an athlete training with weights",
  },
  {
    src: Ane1,
    alt: "Anime illustration",
    flipSrc: Ane5,
    flipAlt: "Ane5 video",
    flipType: "video",
  },
  {
    src: Ane2,
    alt: "Anime illustration",
    flipSrc: Ane6,
    flipAlt: "Ane6 video",
    flipType: "video",
  },
 
  {
    src: Ane3,
    alt: "Anime illustration",
    flipSrc: Ane4,
    flipAlt: "Alternate anime illustration",
  }
  
];

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const PLAN_WINDOW_MS = 24 * 60 * 60 * 1000;

function App() {

  const [tasks, setTasks] = useState(() => {
    const savedTasks = localStorage.getItem("tasks");
    try {
      const parsedTasks = savedTasks ? JSON.parse(savedTasks) : [];
      return Array.isArray(parsedTasks) ? parsedTasks : [];
    } catch {
      return [];
    }
  });
  const [streakTasks, setStreakTasks] = useState(() => {
    const savedStreakTasks = localStorage.getItem("streakTasks");
    try {
      const parsedStreakTasks = savedStreakTasks ? JSON.parse(savedStreakTasks) : [];
      return Array.isArray(parsedStreakTasks) ? parsedStreakTasks : [];
    } catch {
      return [];
    }
  });
  const [task, setTask] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editingTask, setEditingTask] = useState("");
  const [editingStreakId, setEditingStreakId] = useState(null);
  const [editingStreakTask, setEditingStreakTask] = useState("");
  const [selectedStreakId, setSelectedStreakId] = useState(null);
  const [selectedStreakYear, setSelectedStreakYear] = useState(new Date().getFullYear());
  const [visibleStreakId, setVisibleStreakId] = useState(null);
  const [planText, setPlanText] = useState("");
  const [planDate, setPlanDate] = useState(() => getDateKey(new Date()));
  const [plans, setPlans] = useState(() => {
    const savedPlans = localStorage.getItem("plans");
    if (savedPlans !== null) {
      try {
        const parsedPlans = JSON.parse(savedPlans);
        return Array.isArray(parsedPlans)
          ? parsedPlans.map((plan) => {
              const legacyGoalId = /^legacy-(\d+)-/.exec(String(plan.id))?.[1];
              return {
                ...plan,
                goalId: plan.goalId ?? (legacyGoalId ? Number(legacyGoalId) : null),
                createdAt: plan.createdAt ?? (Number.isFinite(Number(plan.id)) ? Number(plan.id) : Date.now()),
                reviewStatus: plan.reviewStatus || "pending",
                evidence: plan.evidence || [],
              };
            })
          : [];
      } catch {
        return [];
      }
    }

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return streakTasks.flatMap((item) =>
      (item.plans || []).map((plan) => ({
        id: `legacy-${item.id}-${plan.id}`,
        text: plan.text,
        goalId: item.id,
        date: plan.day === "today"
          ? getDateKey(today)
          : plan.day === "tomorrow"
            ? getDateKey(tomorrow)
            : "",
      }))
    );
  });
  const [reasonTaskId, setReasonTaskId] = useState(null);
  const [reason, setReason] = useState("");
  const [evidenceUrls, setEvidenceUrls] = useState({});
  const [evidenceError, setEvidenceError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [flippedMotivationImage, setFlippedMotivationImage] = useState(null);
  const motivationGalleryRef = useRef(null);
  const motivationVideoRef = useRef(null);
  const evidenceInputRefs = useRef({});

  useEffect(() => {
    const video = motivationVideoRef.current;
    if (!video) {
      return;
    }

    const activeVideoImage = motivationImages.find(
      (image) => image.flipType === "video" && flippedMotivationImage === `0-${image.src}`
    );

    if (!activeVideoImage) {
      video.pause();
      return;
    }

    video.currentTime = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
        video.play().catch((error) => {
          if (error.name !== "AbortError") {
            console.error("Could not play the motivation video:", error);
          }
        });
      } else {
        video.pause();
      }
    }, {
      root: motivationGalleryRef.current,
      threshold: 0.25,
    });

    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [flippedMotivationImage]);

  const handleMotivationImageClick = (event, imageKey, isFlipped) => {
    setFlippedMotivationImage(isFlipped ? null : imageKey);

    if (!isFlipped) {
      const video = event.currentTarget.querySelector("video");
      if (video) {
        video.currentTime = 0;
        video.play().catch((error) => {
          if (error.name !== "AbortError") {
            console.error("Could not play the motivation video:", error);
          }
        });
      }
    }
  };

  

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("streakTasks", JSON.stringify(streakTasks));
  }, [streakTasks]);

  useEffect(() => {
    localStorage.setItem("plans", JSON.stringify(plans));
  }, [plans]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const objectUrls = [];

    Promise.all(
      plans.flatMap((item) =>
        (item.evidence || []).map(async (evidence) => {
          const stored = await getEvidenceFile(evidence.id);
          if (!stored) {
            return null;
          }
          const url = URL.createObjectURL(stored.blob);
          objectUrls.push(url);
          return [evidence.id, url];
        })
      )
    ).then((entries) => {
      if (!cancelled) {
        setEvidenceUrls(Object.fromEntries(entries.filter(Boolean)));
      }
    }).catch((error) => {
      if (!cancelled) {
        setEvidenceError(`Could not load saved evidence: ${error.message}`);
      }
    });

    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [plans]);

  const addTask = (e) => {
     e.preventDefault();

     if(task.trim() === "") {
        return;
     }

     const newTask = {
         id: Date.now(),
         name: task,
         completed: false,
         createdAt: Date.now(),
         completedAt: null,
     }
 
     setTasks([...tasks, newTask]);
    setTask("");
  }

  const addStreakTask = (e) => {
    e.preventDefault();

    if (task.trim() === "") {
      return;
    }

    setStreakTasks([
      ...streakTasks,
      {
        id: Date.now(),
        name: task.trim(),
        createdAt: Date.now(),
        completedDates: [],
        plans: [],
      },
    ]);
    setTask("");
  };

  const toggleTask = (id) => {
    const updatedTasks = tasks.map((item) =>
        item.id === id
          ? {
              ...item,
              completed: !item.completed,
              completedAt: !item.completed ? Date.now() : null,
            }
          : item
      );

    setTasks(updatedTasks);
  }

  const deleteTask = (id) => {
    setTasks(tasks.filter((item) => item.id !== id));
  };

  const startEditing = (item) => {
    setEditingId(item.id);
    setEditingTask(item.name);
  };

  const saveTask = (id) => {
    if (editingTask.trim() === "") {
      return;
    }

    setTasks(
      tasks.map((item) =>
        item.id === id ? { ...item, name: editingTask.trim() } : item
      )
    );
    setEditingId(null);
    setEditingTask("");
  };

  const isIncomplete = (item) => {
    if (item.completed) {
      return false;
    }

    const createdAt = item.createdAt || item.id;
    const createdDate = new Date(createdAt);
    const today = new Date();
    createdDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return createdDate < today;
  };

  const startReason = (item) => {
    setReasonTaskId(item.id);
    setReason(item.reason || "");
  };

  const saveReason = (id) => {
    if (reason.trim() === "") {
      return;
    }

    setTasks(
      tasks.map((item) =>
        item.id === id ? { ...item, reason: reason.trim() } : item
      )
    );
    setReasonTaskId(null);
    setReason("");
  };

  const today = new Date();
  const todayKey = getDateKey(today);
  const activeStreakId = streakTasks.some((item) => item.id === visibleStreakId)
    ? visibleStreakId
    : streakTasks[0]?.id;
  const selectedPlans = plans.filter((plan) => plan.goalId === activeStreakId);
  const unassignedPlans = plans.filter(
    (plan) => !streakTasks.some((item) => item.id === plan.goalId)
  );
  const plansByDate = selectedPlans.reduce((groups, plan) => {
    const date = plan.date || "";
    groups[date] = [...(groups[date] || []), plan];
    return groups;
  }, {});
  const planDates = Object.keys(plansByDate).sort((a, b) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });
  const unassignedPlansByDate = unassignedPlans.reduce((groups, plan) => {
    const date = plan.date || "";
    groups[date] = [...(groups[date] || []), plan];
    return groups;
  }, {});
  const unassignedPlanDates = Object.keys(unassignedPlansByDate).sort((a, b) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });

  const getHistoryStart = (createdAt) => {
    const start = new Date(createdAt || today);
    start.setHours(0, 0, 0, 0);
    return start > today ? today : start;
  };

  const getHistoryDays = (startDate, isComplete) => {
    const days = [];
    const date = new Date(startDate);

    while (date <= today) {
      const day = new Date(date);
      days.push({
        date: day,
        completed: isComplete(day),
        isToday: getDateKey(day) === todayKey,
      });
      date.setDate(date.getDate() + 1);
    }

    return days;
  };

  const getStreakStats = (item) => {
    const isComplete = (date) => item.completedDates?.includes(getDateKey(date)) || false;
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const days = getHistoryDays(monthStart, isComplete);

    let count = 0;
    const streakDate = new Date(today);
    while (
      streakDate.getFullYear() === today.getFullYear()
      && streakDate.getMonth() === today.getMonth()
      && isComplete(streakDate)
    ) {
      count += 1;
      streakDate.setDate(streakDate.getDate() - 1);
    }

    return { days, count };
  };



  const getOverallStreakStats = () => {
    const isComplete = (date) => {
      const dateKey = getDateKey(date);
      return streakTasks.length > 0 && streakTasks.every((item) =>
        item.completedDates?.includes(dateKey)
      );
    };

    const firstCreatedAt = streakTasks.reduce(
      (earliest, item) => Math.min(earliest, item.createdAt || item.id),
      Date.now()
    );
    const days = getHistoryDays(getHistoryStart(firstCreatedAt), isComplete);

    let count = 0;
    const streakDate = new Date(today);
    while (isComplete(streakDate)) {
      count += 1;
      streakDate.setDate(streakDate.getDate() - 1);
    }

    return { days, count };
  };

  const getStreakYears = (item) => {
    const years = new Set([new Date().getFullYear()]);
    (item.completedDates || []).forEach((dateKey) => years.add(Number(dateKey.slice(0, 4))));
    years.add(new Date(item.createdAt || item.id).getFullYear());
    return [...years].sort((a, b) => b - a);
  };

  const getYearContributionData = (item, year) => {
    const completedDates = new Set(item.completedDates || []);
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    const gridStart = new Date(start);
    gridStart.setDate(start.getDate() - start.getDay());
    const gridEnd = new Date(end);
    gridEnd.setDate(end.getDate() + (6 - end.getDay()));
    const weeks = [];
    const date = new Date(gridStart);

    while (date <= gridEnd) {
      const week = [];
      for (let day = 0; day < 7; day += 1) {
        const current = new Date(date);
        const inYear = current.getFullYear() === year;
        const dateKey = getDateKey(current);
        week.push({
          date: current,
          dateKey,
          completed: inYear && completedDates.has(dateKey),
          inYear,
        });
        date.setDate(date.getDate() + 1);
      }
      weeks.push(week);
    }

    const monthTotals = Array.from({ length: 12 }, (_, month) => ({
      name: new Date(year, month, 1).toLocaleDateString("en-US", { month: "short" }),
      count: 0,
    }));
    const weekdayTotals = Array.from({ length: 7 }, (_, day) => ({
      name: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day],
      count: 0,
    }));

    (item.completedDates || []).forEach((dateKey) => {
      const completedDate = new Date(`${dateKey}T00:00:00`);
      if (completedDate.getFullYear() === year) {
        monthTotals[completedDate.getMonth()].count += 1;
        weekdayTotals[completedDate.getDay()].count += 1;
      }
    });

    return {
      weeks,
      monthTotals,
      weekdayTotals,
      total: monthTotals.reduce((sum, month) => sum + month.count, 0),
    };
  };

  const openStreakDetails = (id) => {
    const item = streakTasks.find((streak) => streak.id === id);
    if (!item) {
      return;
    }

    setSelectedStreakId(selectedStreakId === id ? null : id);
    setSelectedStreakYear(new Date().getFullYear());
  };

  const toggleStreakTask = (id) => {
    const updatedStreakTasks = streakTasks.map((item) => {
        if (item.id !== id) {
          return item;
        }

        const completedDates = item.completedDates || [];
        return {
          ...item,
          completedDates: completedDates.includes(todayKey)
            ? completedDates.filter((date) => date !== todayKey)
            : [...completedDates, todayKey],
        };
      });

    setStreakTasks(updatedStreakTasks);
  };

  const deleteStreakTask = (id) => {
    setStreakTasks(streakTasks.filter((item) => item.id !== id));
  };

  const goToStreak = (id) => {
    document.getElementById(`streak-${id}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const startEditingStreak = (item) => {
    setEditingStreakId(item.id);
    setEditingStreakTask(item.name);
  };

  const saveStreakTask = (id) => {
    if (editingStreakTask.trim() === "") {
      return;
    }

    setStreakTasks(
      streakTasks.map((item) =>
        item.id === id ? { ...item, name: editingStreakTask.trim() } : item
      )
    );
    setEditingStreakId(null);
    setEditingStreakTask("");
  };

  const addPlan = (event, goalId) => {
    event.preventDefault();
    if (planText.trim() === "" || goalId == null) {
      return;
    }

    setPlans((currentPlans) => [
      ...currentPlans,
      {
        id: Date.now(),
        text: planText.trim(),
        date: planDate,
        goalId,
        createdAt: Date.now(),
        reviewStatus: "pending",
        evidence: [],
      },
    ]);
    setPlanText("");
    setPlanDate(getDateKey(new Date()));
  };

  const getPlanCreatedAt = (plan) => {
    const createdAt = Number(plan.createdAt ?? plan.id);
    return Number.isFinite(createdAt) ? createdAt : Date.now();
  };

  const getPlanStatus = (plan) => {
    if (plan.reviewStatus === "completed" || plan.completed) {
      return "completed";
    }
    if (plan.reviewStatus === "rejected") {
      return "rejected";
    }
    if (now >= getPlanCreatedAt(plan) + PLAN_WINDOW_MS) {
      return "expired";
    }
    return plan.reviewStatus === "submitted" ? "submitted" : "pending";
  };

  const submitPlanEvidence = async (planId, event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    const plan = plans.find((item) => item.id === planId);
    if (!plan || !["pending", "submitted"].includes(getPlanStatus(plan)) || files.length === 0) {
      return;
    }

    setEvidenceError("");
    try {
      const savedEvidence = await saveEvidenceFiles(planId, files);
      if (Date.now() >= getPlanCreatedAt(plan) + PLAN_WINDOW_MS) {
        await deleteEvidenceFiles(savedEvidence.map((item) => item.id));
        setEvidenceError("The plan's 24-hour evidence window expired before the upload finished.");
        return;
      }
      setPlans((currentPlans) => currentPlans.map((item) =>
        item.id === planId
          && Date.now() < getPlanCreatedAt(item) + PLAN_WINDOW_MS
          && ["pending", "submitted"].includes(item.reviewStatus || "pending")
          ? {
              ...item,
              evidence: [...(item.evidence || []), ...savedEvidence],
              reviewStatus: "submitted",
            }
          : item
      ));
    } catch (error) {
      setEvidenceError(`Could not save plan evidence: ${error.message}`);
    }
  };

  const updatePlanReview = (planId, reviewStatus) => {
    setPlans((currentPlans) => currentPlans.map((plan) =>
      plan.id === planId
        && plan.reviewStatus === "submitted"
        && Date.now() < getPlanCreatedAt(plan) + PLAN_WINDOW_MS
        ? { ...plan, reviewStatus }
        : plan
    ));
  };

  const deletePlan = async (planId) => {
    const plan = plans.find((item) => item.id === planId);
    try {
      await deleteEvidenceFiles((plan?.evidence || []).map((item) => item.id));
      setPlans((currentPlans) => currentPlans.filter((item) => item.id !== planId));
    } catch (error) {
      setEvidenceError(`Could not delete this plan's evidence: ${error.message}`);
    }
  };

  const assignPlan = (planId, goalId) => {
    setPlans((currentPlans) =>
      currentPlans.map((plan) =>
        plan.id === planId ? { ...plan, goalId } : plan
      )
    );
  };

  const renderPlan = (plan, isUnassigned = false) => {
    const status = getPlanStatus(plan);
    const deadline = getPlanCreatedAt(plan) + PLAN_WINDOW_MS;
    const canReview = status === "submitted" && now < deadline;

    return (
      <article className={`plans-item plans-review-item is-${status}`} key={plan.id}>
        <div className="plans-item-heading">
          <strong>{plan.text}</strong>
          <span className={`plan-status is-${status}`}>
            {/* {status === "completed" ? "✓ Completed" :
              ["rejected", "expired"].includes(status) ? "✕ Not completed" :
                // status === "submitted" ? "Evidence submitted — awaiting confirmation" : "Evidence required"} */}
          </span>
        </div>
        <div className="plans-item-actions">
          {isUnassigned && activeStreakId != null && (
            <button
              className="plans-assign"
              type="button"
              onClick={() => assignPlan(plan.id, activeStreakId)}
            >
              Add to {streakTasks.find((item) => item.id === activeStreakId)?.name}
            </button>
          )}
          <button
            className="plans-delete"
            type="button"
            onClick={() => deletePlan(plan.id)}
            aria-label={`Delete plan: ${plan.text}`}
          >
            Delete
          </button>
        </div>
        {/* {["pending", "submitted"].includes(status) && (
          <div className="plan-evidence-controls">
            <input
              ref={(element) => { evidenceInputRefs.current[plan.id] = element; }}
              className="visually-hidden"
              type="file"
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,.zip"
              multiple
              onChange={(event) => submitPlanEvidence(plan.id, event)}
              // aria-label={`Upload evidence for plan: ${plan.text}`}
            />
            {/* <button
              className="evidence-upload-button"
              type="button"
              onClick={() => evidenceInputRefs.current[plan.id]?.click()}
            >
              {/* {status === "submitted" ? "Add more evidence" : "Upload evidence"} 
            </button> 
            <span className="plan-deadline">Submit and verify by {new Date(deadline).toLocaleString()}</span>
          </div>
        )} */}
        {/* {(plan.evidence || []).length > 0 && (
          <div className="plan-evidence-list">
            <strong>Evidence submitted</strong>
            <div className="plan-evidence-items">
              {plan.evidence.map((evidence) => (
                <div className="plan-evidence-item" key={evidence.id}>
                  {evidenceUrls[evidence.id] && evidence.type?.startsWith("image/") && (
                    <img src={evidenceUrls[evidence.id]} alt={evidence.name} />
                  )}
                  {evidenceUrls[evidence.id] && evidence.type?.startsWith("video/") && (
                    <video src={evidenceUrls[evidence.id]} controls preload="metadata">
                      Your browser cannot play this video.
                    </video>
                  )}
                  {evidenceUrls[evidence.id] ? (
                    <a href={evidenceUrls[evidence.id]} target="_blank" rel="noreferrer" download={evidence.name}>
                      {evidence.name}
                    </a>
                  ) : (
                    <span>{evidence.name} (file unavailable)</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )} */}
        {canReview && (
          <div className="plan-review-actions">
            <span>Review the evidence and choose an outcome:</span>
            <button
              className="plan-approve-button"
              type="button"
              onClick={() => updatePlanReview(plan.id, "completed")}
            >
              ✓ Confirm completed
            </button>
            <button
              className="plan-reject-button"
              type="button"
              onClick={() => updatePlanReview(plan.id, "rejected")}
            >
              ✕ Mark not completed
            </button>
          </div>
        )}
        {status === "rejected" && <p className="plan-result is-not-completed">✕ Not completed — evidence was not approved.</p>}
        {status === "expired" && <p className="plan-result is-not-completed">✕ Not completed — the 24-hour window expired.</p>}
        {status === "completed" && <p className="plan-result is-completed">✓ Completed and confirmed.</p>}
      </article>
    );
  };


  const filteredTasks = tasks.filter((item) => {
    if (filter === "pending") {
      return !item.completed && !isIncomplete(item);
    }

    if (filter === "completed") {
      return item.completed;
    }

    if(filter === "incomplete") {
      return isIncomplete(item);
    }

    return true;
  });
  return (

    <div className="app-shell">
      <aside className="motivation-sidebar" aria-label="Motivational images">
        <p className="motivation-title">Stay disciplined</p>
        <div className="motivation-gallery" ref={motivationGalleryRef}>
          <div className="motivation-gallery-track">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="motivation-gallery-set"
                aria-hidden={copy === 1 ? "true" : undefined}
              >
                {motivationImages.map((image) => {
                  const imageKey = `${copy}-${image.src}`;
                  const isFlipped = flippedMotivationImage === imageKey;

                  return image.flipSrc ? (
                    <button
                      key={imageKey}
                      type="button"
                      className={`motivation-flip-card${isFlipped ? " is-flipped" : ""}`}
                      onClick={(event) => handleMotivationImageClick(event, imageKey, isFlipped)}
                      aria-label={isFlipped ? "Show the front image" : "Flip to the alternate image"}
                      aria-pressed={isFlipped}
                      tabIndex={copy === 1 ? -1 : undefined}
                    >
                      <span className="motivation-flip-inner">
                        <img
                          className="motivation-image motivation-flip-front"
                          src={image.src}
                          alt={copy === 1 ? "" : image.alt}
                          loading="lazy"
                          decoding="async"
                        />
                        {image.flipType === "video" ? (
                          <video
                            ref={copy === 0 && isFlipped ? motivationVideoRef : undefined}
                            className="motivation-image motivation-flip-back"
                            src={image.flipSrc}
                            aria-label={copy === 1 ? undefined : image.flipAlt}
                            autoPlay={isFlipped}
                            muted
                            playsInline
                            preload="none"
                            onEnded={() => setFlippedMotivationImage(null)}
                          />
                        ) : (
                          <img
                            className="motivation-image motivation-flip-back"
                            src={image.flipSrc}
                            alt={copy === 1 ? "" : image.flipAlt}
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                      </span>
                    </button>
                  ) : (
                    <img
                      key={imageKey}
                      className="motivation-image"
                      src={image.src}
                      alt={copy === 1 ? "" : image.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </aside>
      <main className="app-content">
      <div className="app-header">
        <h1>Follow Your Path</h1>
        <button
          className="theme-toggle"
          type="button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          <svg
            className="theme-toggle-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
          >
            {theme === "dark" ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </>
            ) : (
              <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
            )}
          </svg>
        </button>
      </div>
      <form className="task-form" onSubmit={addTask}>
        <input className="task-input1" placeholder="Enter task..." value={task} onChange={(e) => setTask(e.target.value)} />
        <button className="task-input" type="submit">Add Task</button>
        <button className="streak-add-button" type="button" onClick={addStreakTask} aria-label="Add daily goal">
          + Daily goal
        </button>
      </form>
      <br />
      <div className="filters">
        <button className="b1" onClick={() => setFilter("all")}>All</button>
        <button className="b2" onClick={() => setFilter("completed")}>Completed </button>
        <button className="b3" onClick={() => setFilter("incomplete")}>Incomplete</button>
        <button className="b3" onClick={() => setFilter("pending")}>Pending</button>
        <button className="b3" onClick={() => setFilter("streak")}>Daily</button>
        <button className="b3" onClick={() => setFilter("plans")}>Plans</button>
      </div>
      <br />
      {filter === "streak" && (
        <section className="streak-panel" aria-labelledby="streak-title">
          <h2 id="streak-title">
            Daily ({streakTasks.length} Goal{streakTasks.length === 1 ? "" : "s"})
          </h2>
          {streakTasks.length === 0 ? (
            <p className="streak-empty">Add a daily goal to begin.</p>
          ) : (
            <div className="streak-cards">
              <div className="streak-selector">
                <label htmlFor="streak-view-selector">Select a daily goal</label>
                <select
                  id="streak-view-selector"
                  value={activeStreakId || ""}
                  onChange={(e) => setVisibleStreakId(Number(e.target.value))}
                >
                  {streakTasks.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>
              {streakTasks.filter((item) => item.id === activeStreakId).map((item) => {
                const { days, count } = getStreakStats(item);

                return (
                  <article className="streak-card" id={`streak-${item.id}`} key={item.id}>
                    <div className="streak-heading">
                      <div>
                        <div className="streak-title-row">
                        <button
                          className="streak-name-button"
                          type="button"
                          onClick={() => openStreakDetails(item.id)}
                          aria-expanded={selectedStreakId === item.id}
                          aria-label={`View yearly history for ${item.name}`}
                        >
                          {item.name}
                        </button>
                        </div>
                        <p>
                          {count === 0
                            ? "Your streak is missing"
                            : `${count} day${count === 1 ? "" : "s"} in a row`}
                        </p>
                      </div>
                      <span className="streak-total">{count}</span>
                    </div>
                    {selectedStreakId === item.id && (() => {
                      const years = getStreakYears(item);
                      const contributionData = getYearContributionData(item, selectedStreakYear);

                      return (
                        <div className="streak-history" aria-label={`${item.name} yearly history`}>
                          <div className="streak-history-header">
                            <div>
                              <h3 className="streak-history-name">{item.name}</h3>
                              <h4>{contributionData.total} contributions in {selectedStreakYear}</h4>
                              <p>Daily completion history</p>
                            </div>
                            <label className="streak-year-picker">
                              Year
                              <select
                                value={selectedStreakYear}
                                onChange={(e) => setSelectedStreakYear(Number(e.target.value))}
                              >
                                {years.map((year) => <option key={year} value={year}>{year}</option>)}
                              </select>
                            </label>
                          </div>
                          <div className="streak-month-legend" aria-label="Monthly contributions">
                            {contributionData.monthTotals.map((month) => (
                              <span key={month.name}>
                                <strong>{month.name}</strong>
                                <small>{month.count} {month.count === 1 ? "day" : "days"}</small>
                              </span>
                            ))}
                          </div>
                          <div className="streak-heatmap-wrap">
                            <div className="streak-weekday-labels" aria-hidden="true">
                              <span>Mon</span>
                              <span>Wed</span>
                              <span>Fri</span>
                            </div>
                            <div className="streak-heatmap">
                              <div className="streak-heatmap-grid">
                                {contributionData.weeks.map((week, index) => (
                                  <div className="streak-heatmap-week" key={index}>
                                    {week.map((day) => (
                                      <span
                                        className={`streak-heatmap-day ${day.inYear ? (day.completed ? "is-complete" : "is-empty") : "is-outside"}`}
                                        key={day.dateKey}
                                        title={day.inYear ? `${day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}: ${day.completed ? "completed" : "not completed"}` : ""}
                                      />
                                    ))}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="streak-history-footer">
                            <span>Completions by weekday</span>
                            <div>
                              {contributionData.weekdayTotals.map((day) => (
                                <span key={day.name}><strong>{day.count}</strong> {day.name}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                    <div className={`streak-count-hero ${count === 0 ? "is-missing" : ""}`}>
                      {count > 0 && <img src={completedEmoji} alt="Completed streak" loading="lazy" decoding="async" />}
                      <strong>{count}</strong>
                      <span>day streak!</span>
                    </div>
                    <div className="streak-task">
                      {editingStreakId === item.id ? (
                        <input
                          className="streak-edit-input"
                          value={editingStreakTask}
                          onChange={(e) => setEditingStreakTask(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && saveStreakTask(item.id)}
                          autoFocus
                        />
                      ) : (
                        <label>
                          <input
                            className="task-checkbox"
                            type="checkbox"
                            checked={item.completedDates?.includes(todayKey) || false}
                            onChange={() => toggleStreakTask(item.id)}
                            aria-label={`Complete daily streak task: ${item.name}`}
                          />
                          <span>Complete today</span>
                        </label>
                      )}
                      <div className="streak-task-actions">
                        <button
                          className="b2"
                          type="button"
                          onClick={() => {
                            setVisibleStreakId(item.id);
                            setFilter("plans");
                          }}
                        >
                          Plans
                        </button>
                        {editingStreakId === item.id ? (
                          <>
                            <button className="b2" type="button" onClick={() => saveStreakTask(item.id)}>
                              Save
                            </button>
                            <button className="b3" type="button" onClick={() => setEditingStreakId(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button className="b1" type="button" onClick={() => startEditingStreak(item)}>
                            Edit
                          </button>
                        )}
                        <button className="b3" type="button" onClick={() => deleteStreakTask(item.id)}>
                          Delete
                        </button>
                      </div>
                    </div>
                    <h3 className="streak-month-title">
                      {today.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </h3>
                    <div className="streak-days">
                      {days.map((day) => (
                        <div className="streak-day" key={getDateKey(day.date)}>
                          <span className="streak-date">
                            {day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </span>
                          <span
                            className={`streak-circle ${day.completed ? "is-complete" : "is-incomplete"}`}
                            aria-label={`${day.date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}: ${day.completed ? "complete" : "not complete"}`}
                          >
                            <img
                              src={day.completed ? completedEmoji : incompleteEmoji}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                          </span>
                          {day.isToday && <span className="today-label">Today</span>}
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
      {filter === "plans" && (
        <section className="plans-panel" aria-labelledby="plans-title">
          <h2 id="plans-title">Plans by Daily goal</h2>
          {streakTasks.length === 0 ? (
            <p className="streak-empty">Add a daily goal before creating plans.</p>
          ) : (
            <>
              <div className="streak-selector plans-selector">
                <label htmlFor="plans-streak-selector">Select a Daily goal</label>
                <select
                  id="plans-streak-selector"
                  value={activeStreakId || ""}
                  onChange={(event) => setVisibleStreakId(Number(event.target.value))}
                >
                  {streakTasks.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>
              <h3 className="plans-goal-title">
                {streakTasks.find((item) => item.id === activeStreakId)?.name}
              </h3>
              {evidenceError && <p className="evidence-error" role="alert">{evidenceError}</p>}
              <form className="plans-form" onSubmit={(event) => addPlan(event, activeStreakId)}>
                <input
                  className="plans-input"
                  value={planText}
                  onChange={(event) => setPlanText(event.target.value)}
                  placeholder="Enter a plan..."
                  aria-label="Plan"
                  required
                />
                <label>
                  Date
                  <input
                    type="date"
                    value={planDate}
                    onChange={(event) => setPlanDate(event.target.value)}
                    required
                  />
                </label>
                <button className="b2" type="submit">Add plan</button>
              </form>
              {planDates.length === 0 ? (
                <p className="streak-empty">No plans for this Daily goal yet.</p>
              ) : (
                <div className="plans-by-date">
                  {planDates.map((date) => (
                    <section className="plans-date-group" key={date}>
                      <h3>
                        {date
                          ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
                              weekday: "long",
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })
                          : "Date not set"}
                      </h3>
                      {plansByDate[date].map((plan) => renderPlan(plan))}
                    </section>
                  ))}
                </div>
              )}
            </>
          )}
          {unassignedPlanDates.length > 0 && (
            <section className="plans-unassigned">
              <h3>Plans not linked to a Daily goal</h3>
              <p>These plans were saved before plans were tied to an individual goal.</p>
              {unassignedPlanDates.map((date) => (
                <div key={date}>
                  <h4>
                    {date
                      ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "Date not set"}
                  </h4>
                  {unassignedPlansByDate[date].map((plan) => renderPlan(plan, true))}
                </div>
              ))}
            </section>
          )}
        </section>
      )}
      {filter !== "streak" && filter !== "plans" && (
        <>
          <div>Total Tasks: {tasks.length}</div>
          <div>Incomplete Tasks: {tasks.filter(isIncomplete).length}</div>
          {filteredTasks.length === 0 ? (
            <div>No tasks found</div>
          ): (
            <ul>
              {filteredTasks.map((item) => (
                <li key={item.id}>
              {editingId === item.id ? (
                <input
                  className="task-edit-input"
                  value={editingTask}
                  onChange={(e) => setEditingTask(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveTask(item.id)}
                />
              ) : (
                <label className={item.completed ? "completed" : ""}>
                  {item.completed ? (
                    <img className="task-status-emoji" src={completedEmoji} alt="Completed task" loading="lazy" decoding="async" />
                  ) : isIncomplete(item) ? (
                    <img className="task-status-emoji" src={incompleteEmoji} alt="Incomplete task" loading="lazy" decoding="async" />
                  ) : (
                    <>
                      <img className="task-status-emoji" src={incompleteEmoji} alt="Pending task" loading="lazy" decoding="async" />
                      <input
                        className="task-checkbox"
                        type="checkbox"
                        checked={item.completed}
                        aria-label="Mark task complete"
                        onChange={() => toggleTask(item.id)}
                      />
                    </>
                  )}
                  {item.name}
                </label>
              )}

              {editingId === item.id ? (
                <button className="b2" type="button" onClick={() => saveTask(item.id)}>
                  Save
                </button>
              ) : (
                <button className="b1" type="button" onClick={() => startEditing(item)}>
                  Edit
                </button>
              )}
              <button className="b3" type="button" onClick={() => deleteTask(item.id)}>
                Delete
              </button>
              {isIncomplete(item) && (
                reasonTaskId === item.id ? (
                  <div className="reason-form">
                    <input
                      className="reason-input"
                      placeholder="Why wasn't this completed?"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                    <button className="b2" onClick={() => saveReason(item.id)}>
                      Save reason
                    </button>
                    <button className="b3" onClick={() => setReasonTaskId(null)}>
                      Cancel
                    </button>
                    
                  </div>
                ) : (
                  <button className="reason-button" onClick={() => startReason(item)}>
                    {item.reason ? "Edit reason" : "Why wasn't this completed?"}
                    
                  </button>
                  
                )
                
              )}
              {isIncomplete(item) && item.reason && (
                <div className="saved-reason">
                  <strong>Reason:</strong> {item.reason}
                </div>
              )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      </main>
    </div>
  )
}

export default App;
