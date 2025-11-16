import { useState, useEffect } from "react";
import "./Contribution401K.css";

function Contribution401K() {
  const [currentUser, setCurrentUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    salary: "",
    age: "",
  });
  const [showUserForm, setShowUserForm] = useState(false);
  const [formData, setFormData] = useState({
    employeeContribution: "6",
    contributionType: "percentage", // 'percentage' or 'fixed'
    payPeriod: "bi-weekly",
  });

  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [savedSettings, setSavedSettings] = useState({
    employeeContribution: "6",
    contributionType: "percentage",
    payPeriod: "bi-weekly",
  });
  const [expandedYears, setExpandedYears] = useState(new Set());

  const fetchContributions = async () => {
    if (!currentUser) return;

    try {
      const response = await fetch(
        `http://localhost:4000/api/contributions?userId=${currentUser.id}`
      );
      if (response.ok) {
        const data = await response.json();
        setContributions(data);

        // Load the most recent contribution as the saved settings
        if (data && data.length > 0) {
          // Sort by date (most recent first) and get the latest
          const sortedContributions = [...data].sort(
            (a, b) => new Date(b.date) - new Date(a.date)
          );
          const latestContribution = sortedContributions[0];

          // Update saved settings with the latest contribution
          setSavedSettings({
            employeeContribution:
              latestContribution.employeeContribution.toString(),
            contributionType: latestContribution.contributionType,
            payPeriod: latestContribution.payPeriod || "bi-weekly",
          });
        } else {
          // No contributions found - reset to default settings
          setSavedSettings({
            employeeContribution: "6",
            contributionType: "percentage",
            payPeriod: "bi-weekly",
          });
        }
      }
    } catch (error) {
      console.error("Error fetching contributions:", error);
      // On error, reset to defaults
      setSavedSettings({
        employeeContribution: "6",
        contributionType: "percentage",
        payPeriod: "bi-weekly",
      });
    }
  };

  // Fetch existing contributions when user changes
  useEffect(() => {
    if (currentUser) {
      // Reset editing state and form data when user changes
      setIsEditing(false);
      setFormData({
        employeeContribution: "6",
        contributionType: "percentage",
        payPeriod: "bi-weekly",
      });
      setMessage("");
      // Fetch contributions for the new user
      fetchContributions();
    } else {
      // Reset everything when no user is selected
      setContributions([]);
      setSavedSettings({
        employeeContribution: "6",
        contributionType: "percentage",
        payPeriod: "bi-weekly",
      });
      setIsEditing(false);
      setFormData({
        employeeContribution: "6",
        contributionType: "percentage",
        payPeriod: "bi-weekly",
      });
    }
  }, [currentUser]);

  const handleUserFormChange = (e) => {
    const { name, value } = e.target;
    setUserForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("http://localhost:4000/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userForm),
      });

      if (response.ok) {
        const user = await response.json();
        setCurrentUser(user);
        setShowUserForm(false);
        setUserForm({ name: "", email: "", salary: "", age: "" });
        setMessage("User created successfully!");
        fetchUsers(); // Refresh user list
        setTimeout(() => setMessage(""), 3000);
      } else {
        const error = await response.json();
        if (response.status === 409 && error.user) {
          // User already exists, use existing user
          setCurrentUser(error.user);
          setShowUserForm(false);
          setUserForm({ name: "", email: "", salary: "", age: "" });
          setMessage("Welcome back!");
          fetchUsers(); // Refresh user list
          setTimeout(() => setMessage(""), 3000);
        } else {
          setMessage(error.error || "Error creating user");
        }
      }
    } catch (error) {
      console.error("Error:", error);
      setMessage("Error connecting to server");
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const handleUserSelect = (user) => {
    setCurrentUser(user);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // If contribution type is changing, reset the contribution value
    if (name === "contributionType") {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        employeeContribution: "6",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    // Validate user is logged in
    if (!currentUser) {
      setMessage("Please select or create a user first");
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    // Validate that contribution is greater than 0
    if (parseFloat(formData.employeeContribution) <= 0) {
      setMessage("Please set contribution greater than 0");
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    try {
      const response = await fetch("http://localhost:4000/api/contributions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUser.id,
          ...formData,
          employeeContribution: parseFloat(formData.employeeContribution),
          employerMatch: 0,
          date: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setMessage("Contribution Rate Saved Successfully!");
        // Save current settings as the new saved settings
        setSavedSettings({
          employeeContribution: formData.employeeContribution,
          contributionType: formData.contributionType,
          payPeriod: formData.payPeriod,
        });
        setFormData({
          employeeContribution: "6",
          contributionType: "percentage",
          payPeriod: "bi-weekly",
        });
        setIsEditing(false); // Exit edit mode after saving
        fetchContributions();
      } else {
        setMessage("Error saving contribution");
      }
    } catch (error) {
      console.error("Error:", error);
      setMessage("Error connecting to server");
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const calculateAnnual = (amount, type, payPeriod) => {
    if (!amount || isNaN(amount) || !currentUser) return 0;

    if (type === "percentage") {
      // Calculate based on paycheck amount (semi-monthly)
      const paycheckAmount = currentUser.salary / 24; // Semi-monthly paycheck
      const contributionPerPaycheck = (amount / 100) * paycheckAmount;
      return contributionPerPaycheck * 24; // Annual contribution
    } else {
      // Fixed amount: calculate based on semi-monthly pay period (24 periods per year)
      return amount * 24; // Semi-monthly paychecks
    }
  };

  // Calculate annual contribution based on current form data (when editing) or saved settings (when not editing)
  const totalEmployeeAnnual = calculateAnnual(
    formData.employeeContribution,
    formData.contributionType,
    formData.payPeriod
  );

  // For display purposes, use saved settings when not editing, otherwise use form data
  const displayAnnual = isEditing
    ? totalEmployeeAnnual
    : calculateAnnual(
        savedSettings.employeeContribution || "6",
        savedSettings.contributionType || "percentage",
        savedSettings.payPeriod || "bi-weekly"
      );
  const totalAnnual = displayAnnual;

  // YTD Data - use user's salary if available, otherwise return zeros/empty
  const userSalary = currentUser?.salary || 0;
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth(); // 0-11
  const monthsPassed = currentMonth + 1; // January = 1, December = 12

  // Mock contribution rate for fallback (only used when user exists)
  const mockContributionRate = 6.0;

  // Use saved settings if available, otherwise use defaults
  const activeContributionType = savedSettings.contributionType || "percentage";
  const activeContributionAmount = parseFloat(
    savedSettings.employeeContribution || 0
  );
  const activePayPeriod = savedSettings.payPeriod || "bi-weekly";

  // Calculate effective contribution rate and monthly contribution
  // Return zeros if no user is selected
  let monthlyContribution = 0;
  let effectiveRate = 0;
  let projectedAnnual = 0;

  if (!currentUser) {
    // If no user selected, keep everything at 0
    monthlyContribution = 0;
    effectiveRate = 0;
    projectedAnnual = 0;
  } else if (activeContributionAmount > 0) {
    if (activeContributionType === "percentage") {
      // Percentage-based: calculate from paycheck amount (semi-monthly)
      const paycheckAmount = userSalary / 24; // Semi-monthly paycheck
      const contributionPerPaycheck =
        (activeContributionAmount / 100) * paycheckAmount;
      const annualContribution = contributionPerPaycheck * 24;
      monthlyContribution = annualContribution / 12;
      effectiveRate = activeContributionAmount;
      projectedAnnual = annualContribution;
    } else {
      // Fixed amount: calculate based on semi-monthly pay period (24 periods per year)
      const periods = 24; // Semi-monthly paychecks
      const annualContribution = activeContributionAmount * periods;
      monthlyContribution = annualContribution / 12;
      effectiveRate =
        Math.round((annualContribution / userSalary) * 100 * 100) / 100; // Round to 2 decimal places
      projectedAnnual = annualContribution;
    }
  } else if (currentUser && userSalary > 0) {
    // Fallback to mock data if no settings saved (only if user exists)
    // Calculate based on paycheck amount (semi-monthly)
    const paycheckAmount = userSalary / 24; // Semi-monthly paycheck
    const contributionPerPaycheck =
      (mockContributionRate / 100) * paycheckAmount;
    const annualContribution = contributionPerPaycheck * 24;
    monthlyContribution = annualContribution / 12;
    effectiveRate = mockContributionRate;
    projectedAnnual = annualContribution;
  }

  // Calculate historical monthly contribution (for past months/years)
  // Use a fixed historical rate (6% as fallback) for past contributions
  // Only calculate if user exists
  const historicalContributionRate = 6.0; // Default historical rate
  const paycheckAmount = currentUser && userSalary > 0 ? userSalary / 24 : 0;
  const historicalContributionPerPaycheck =
    paycheckAmount > 0
      ? (historicalContributionRate / 100) * paycheckAmount
      : 0;
  const historicalAnnualContribution = historicalContributionPerPaycheck * 24;
  const historicalMonthlyContribution = historicalAnnualContribution / 12;

  // Calculate YTD contributions: historical months + current months (Nov-Dec)
  const historicalMonthsContribution =
    historicalMonthlyContribution * Math.max(0, monthsPassed - 2);
  const remainingMonthsContribution =
    monthlyContribution * Math.min(2, monthsPassed);
  const ytdContributions =
    historicalMonthsContribution + remainingMonthsContribution;

  // Generate multi-year contribution history (last 5 years + current year)
  // Only generate if user exists
  const currentYear = currentDate.getFullYear();
  const yearsOfHistory = [];
  const toggleYear = (year) => {
    setExpandedYears((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(year)) {
        newSet.delete(year);
      } else {
        newSet.add(year);
      }
      return newSet;
    });
  };

  // Generate data for each year (going back 5 years) - only if user exists
  if (currentUser && userSalary > 0) {
    for (let yearOffset = 4; yearOffset >= 0; yearOffset--) {
      const year = currentYear - yearOffset;
      const monthsForYear = [];

      // For past years, show all 12 months. For current year, show months passed
      const monthsToShow = year < currentYear ? 12 : monthsPassed;

      // For 2025 (current year), November (10) and December (11) use current rate
      // All other months use historical rate
      const currentYearMonth = year === currentYear ? currentMonth : -1; // 0-11, or -1 if not current year

      let yearTotal = 0;

      for (let monthIndex = 0; monthIndex < monthsToShow; monthIndex++) {
        const monthDate = new Date(year, monthIndex, 1);

        // Use current contribution rate only for November (10) and December (11) of current year
        // All other months use historical rate
        const useCurrentRate = year === currentYear && monthIndex >= 10; // Nov (10) and Dec (11)
        const monthContribution = useCurrentRate
          ? monthlyContribution
          : historicalMonthlyContribution;

        monthsForYear.push({
          monthName: monthDate.toLocaleDateString("en-US", {
            month: "short",
          }),
          monthNumber: monthIndex + 1,
          contribution: monthContribution,
        });

        yearTotal += monthContribution;
      }

      yearsOfHistory.push({
        year,
        months: monthsForYear,
        total: yearTotal,
        isCurrentYear: year === currentYear,
      });
    }
  }

  // Retirement Impact Calculations
  const userAge = currentUser?.age || 0; // Use user's age, return 0 if not set
  const retirementAge = 65;
  const yearsUntilRetirement = retirementAge - userAge;
  const annualReturnRate = 0.07; // 7% average annual return

  // Calculate retirement savings with compound interest
  // Return 0 if no user or invalid data
  const calculateRetirementSavings = (
    contributionRate,
    contributionType = "percentage"
  ) => {
    if (!currentUser || userSalary === 0 || userAge === 0) {
      return 0;
    }

    let annualContribution;

    if (contributionType === "percentage") {
      // Calculate based on paycheck amount (semi-monthly)
      const paycheckAmount = userSalary / 24; // Semi-monthly paycheck
      const contributionPerPaycheck = (contributionRate / 100) * paycheckAmount;
      annualContribution = contributionPerPaycheck * 24;
    } else {
      // For fixed amount, calculate annual based on semi-monthly pay period (24 periods per year)
      annualContribution = contributionRate * 24; // Semi-monthly paychecks
    }

    let totalSavings = 0;

    // Compound interest calculation
    for (let year = 0; year < yearsUntilRetirement; year++) {
      totalSavings = totalSavings * (1 + annualReturnRate) + annualContribution;
    }

    return totalSavings;
  };

  // Use saved settings to calculate retirement impact
  // If saved settings exist and have a contribution amount, use those
  // Otherwise fall back to form data if user is editing, or mock rate
  const savedContributionAmount = parseFloat(
    savedSettings.employeeContribution || 0
  );
  const savedContributionType = savedSettings.contributionType || "percentage";

  let currentRate;
  let currentRateType;

  if (savedContributionAmount > 0) {
    // Use saved settings if they exist
    if (savedContributionType === "percentage") {
      currentRate = savedContributionAmount;
      currentRateType = "percentage";
    } else {
      // For fixed amount, convert to percentage equivalent for retirement calculations
      const periodsPerYear = {
        weekly: 52,
        "bi-weekly": 26,
        "semi-monthly": 24,
        monthly: 12,
      };
      const periods = 24; // Semi-monthly paychecks
      const annualContribution = savedContributionAmount * periods;
      currentRate =
        Math.round((annualContribution / userSalary) * 100 * 100) / 100; // Round to 2 decimal places
      currentRateType = "percentage"; // Convert to percentage for calculation
    }
  } else if (
    formData.contributionType === "percentage" &&
    parseFloat(formData.employeeContribution) > 0
  ) {
    // Fall back to form data if editing and no saved settings
    currentRate = parseFloat(formData.employeeContribution);
    currentRateType = "percentage";
  } else if (currentUser && userSalary > 0) {
    // Final fallback to mock rate (only if user exists)
    currentRate = mockContributionRate;
    currentRateType = "percentage";
  } else {
    // No user selected - use 0
    currentRate = 0;
    currentRateType = "percentage";
  }

  const currentRetirementSavings = calculateRetirementSavings(
    currentRate,
    currentRateType
  );
  const impactScenarios = [
    { increase: 1, label: "+1%" },
    { increase: 2, label: "+2%" },
    { increase: 3, label: "+3%" },
    { increase: 5, label: "+5%" },
  ].map((scenario) => {
    const newRate = currentRate + scenario.increase;
    const newSavings = calculateRetirementSavings(newRate, "percentage");
    const difference = newSavings - currentRetirementSavings;
    return {
      ...scenario,
      newRate,
      newSavings,
      difference,
    };
  });

  // Fetch users on mount
  const [users, setUsers] = useState([]);

  const fetchUsers = async () => {
    try {
      const response = await fetch("http://localhost:4000/api/users");
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="contribution-container">
      {/* Header with User Selection */}
      <div className="app-header">
        <div className="header-left">
          <div className="contribution-header">
            <h1>401(k) Contribution Planner</h1>
            <p>Plan and track your retirement savings contributions</p>
          </div>
        </div>
        <div className="header-right">
          <div className="user-selector">
            {currentUser ? (
              <div className="current-user-display">
                <div className="user-info-compact">
                  <span className="user-name-compact">
                    <strong>{currentUser.name}</strong>
                  </span>
                  <span className="user-email-compact">
                    {currentUser.email}
                  </span>
                  {currentUser.salary && (
                    <span className="user-salary-compact">
                      ${currentUser.salary.toLocaleString()}/year
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="switch-user-btn"
                  onClick={() => {
                    setCurrentUser(null);
                  }}
                >
                  Switch User
                </button>
              </div>
            ) : (
              <div className="user-selector-dropdown">
                <select
                  className="user-select"
                  value={currentUser ? currentUser.id : ""}
                  onChange={(e) => {
                    const selectedUser = users.find(
                      (u) => u.id === e.target.value
                    );
                    if (selectedUser) {
                      handleUserSelect(selectedUser);
                    } else if (e.target.value === "") {
                      setCurrentUser(null);
                    }
                  }}
                >
                  <option value="">Select User...</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="toggle-form-btn"
                  onClick={() => setShowUserForm(!showUserForm)}
                >
                  {showUserForm ? "Cancel" : "+ New User"}
                </button>
              </div>
            )}

            {showUserForm && !currentUser && (
              <div className="user-form-compact">
                <form onSubmit={handleCreateUser} className="user-form-inline">
                  <div className="form-row">
                    <input
                      type="text"
                      name="name"
                      value={userForm.name}
                      onChange={handleUserFormChange}
                      required
                      placeholder="Name"
                    />
                    <input
                      type="email"
                      name="email"
                      value={userForm.email}
                      onChange={handleUserFormChange}
                      required
                      placeholder="Email"
                    />
                    <input
                      type="number"
                      name="salary"
                      value={userForm.salary}
                      onChange={handleUserFormChange}
                      required
                      min="0"
                      step="1000"
                      placeholder="Salary ($)"
                    />
                    <input
                      type="number"
                      name="age"
                      value={userForm.age}
                      onChange={handleUserFormChange}
                      required
                      min="1"
                      max="150"
                      placeholder="Age"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="submit-btn-inline"
                    >
                      {loading ? "Creating..." : "Create"}
                    </button>
                  </div>
                  {message && (
                    <div
                      className={`message ${
                        message.includes("Error") ? "error" : "success"
                      }`}
                    >
                      {message}
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content - Always Visible */}
      <>
        {/* Set Contribution Settings Section */}
        {!currentUser && (
          <div className="user-prompt">
            <p>Please select or create a user to manage your contributions.</p>
          </div>
        )}

        <div className="contribution-form-section">
          <div className="settings-header">
            <h2>Contribution Settings</h2>
            {!isEditing && currentUser && (
              <button
                type="button"
                className="edit-btn"
                onClick={() => {
                  setIsEditing(true);
                  // Load saved settings into form when editing
                  setFormData({
                    ...savedSettings,
                    employeeContribution:
                      savedSettings.employeeContribution || "6",
                  });
                }}
              >
                Edit
              </button>
            )}
          </div>

          {!isEditing ? (
            // Display View
            <div className="settings-display">
              {currentUser ? (
                <>
                  <div className="display-row">
                    <span className="display-label">Contribution Type:</span>
                    <span className="display-value">
                      {savedSettings.contributionType === "percentage"
                        ? "Percentage of Paycheck"
                        : "Fixed Amount"}
                    </span>
                  </div>
                  <div className="display-row">
                    <span className="display-label">Contribution:</span>
                    <span className="display-value">
                      {savedSettings.contributionType === "percentage"
                        ? `${parseFloat(
                            savedSettings.employeeContribution || 0
                          ).toFixed(2)}%`
                        : `$${Math.round(
                            parseFloat(savedSettings.employeeContribution || 0)
                          ).toLocaleString()}`}
                    </span>
                  </div>
                </>
              ) : (
                <div className="display-placeholder">
                  <p>No user selected. Select or create a user above.</p>
                </div>
              )}
            </div>
          ) : (
            // Edit Form
            <form onSubmit={handleSubmit} className="contribution-form">
              <div className="form-group">
                <label htmlFor="contributionType">Contribution Type</label>
                <select
                  id="contributionType"
                  name="contributionType"
                  value={formData.contributionType}
                  onChange={handleChange}
                  disabled={!currentUser}
                >
                  <option value="percentage">Percentage of Paycheck</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>

              <div className="form-group slider-group">
                <label htmlFor="employeeContribution">
                  Contribution
                  {formData.contributionType === "percentage" ? " (%)" : " ($)"}
                </label>
                <div className="slider-container">
                  <div className="slider-wrapper">
                    <div className="slider-track-wrapper">
                      <div className="slider-track-background"></div>
                      {(() => {
                        const value =
                          parseFloat(formData.employeeContribution) || 0;
                        const userSalary = currentUser?.salary || 75000;
                        const paycheckAmount = userSalary / 24; // Semi-monthly paycheck
                        const max =
                          formData.contributionType === "percentage"
                            ? 100
                            : paycheckAmount;
                        const percentage = Math.min(
                          100,
                          Math.max(0, (value / max) * 100)
                        );
                        const displayValue =
                          formData.contributionType === "percentage"
                            ? `${value.toFixed(2)}%`
                            : `$${Math.round(value).toLocaleString()}`;

                        // Use a fixed step of $10 for fixed dollar amounts (allows precise input)
                        const fixedStep = 10;

                        return (
                          <>
                            <div
                              className="slider-fill"
                              style={{ width: `${percentage}%` }}
                            />
                            <div
                              className="slider-tooltip"
                              style={{ left: `${percentage}%` }}
                            >
                              {displayValue}
                            </div>
                            <input
                              type="range"
                              id="employeeContribution"
                              name="employeeContribution"
                              value={formData.employeeContribution}
                              onChange={handleChange}
                              min="0"
                              max={max}
                              step={
                                formData.contributionType === "percentage"
                                  ? "0.1"
                                  : fixedStep.toString()
                              }
                              className="slider"
                              disabled={!currentUser}
                            />
                          </>
                        );
                      })()}
                    </div>
                  </div>
                  <div className="slider-input-wrapper">
                    <input
                      type="number"
                      name="employeeContribution"
                      value={formData.employeeContribution}
                      onChange={handleChange}
                      min="0"
                      max={
                        formData.contributionType === "percentage"
                          ? 100
                          : (currentUser?.salary || 75000) / 24
                      }
                      step={
                        formData.contributionType === "percentage"
                          ? "0.1"
                          : "10"
                      }
                      className="slider-input"
                      placeholder={
                        formData.contributionType === "percentage" ? "0.0" : "0"
                      }
                      disabled={!currentUser}
                    />
                    <span className="slider-input-suffix">
                      {formData.contributionType === "percentage" ? "%" : "$"}
                    </span>
                  </div>
                </div>
              </div>

              {message && (
                <div
                  className={`message ${
                    message.includes("Error") ? "error" : "success"
                  }`}
                >
                  {message}
                </div>
              )}

              <div className="form-actions">
                <button
                  type="submit"
                  disabled={loading || !currentUser}
                  className="submit-btn"
                >
                  {loading ? "Saving..." : "Save Contribution Rate"}
                </button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setIsEditing(false);
                    setFormData({
                      employeeContribution: "6",
                      contributionType: "percentage",
                      payPeriod: "bi-weekly",
                    });
                    setMessage("");
                  }}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {totalAnnual > 0 && currentUser && (
            <div className="annual-summary">
              <h3>Annual Projection</h3>
              <div className="summary-grid">
                <div className="summary-item total">
                  <span className="summary-label">
                    Total Annual Contribution:
                  </span>
                  <span className="summary-value">
                    $
                    {totalAnnual.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* YTD Contributions Section */}
        {currentUser ? (
          <div className="ytd-section">
            <h2>Year-to-Date Summary</h2>
            <div className="ytd-grid">
              <div className="ytd-card">
                <div className="ytd-label">YTD Contributions</div>
                <div className="ytd-value">
                  $
                  {ytdContributions.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="ytd-subtext">
                  Through{" "}
                  {currentDate.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </div>
              </div>
              <div className="ytd-card">
                <div className="ytd-label">Current Contribution Rate</div>
                <div className="ytd-value">
                  {activeContributionType === "percentage" &&
                  activeContributionAmount > 0
                    ? `${effectiveRate.toFixed(2)}%`
                    : activeContributionAmount > 0
                    ? `${effectiveRate.toFixed(2)}%`
                    : `${effectiveRate.toFixed(2)}%`}
                </div>
                <div className="ytd-subtext">
                  {activeContributionType === "percentage" &&
                  activeContributionAmount > 0
                    ? `${activeContributionAmount.toFixed(2)}% of paycheck`
                    : activeContributionAmount > 0
                    ? `$${Math.round(
                        activeContributionAmount
                      ).toLocaleString()} per paycheck (semi-monthly)`
                    : `of $${Math.round(
                        userSalary / 24
                      ).toLocaleString()} per paycheck`}
                </div>
              </div>
              <div className="ytd-card">
                <div className="ytd-label">Projected Annual</div>
                <div className="ytd-value">
                  $
                  {projectedAnnual.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="ytd-subtext">Based on current rate</div>
              </div>
            </div>

            <div className="yearly-breakdown">
              <h3>Contribution History by Year</h3>
              <div className="years-list">
                {yearsOfHistory.map((yearData) => (
                  <div key={yearData.year} className="year-dropdown">
                    <div
                      className="year-header"
                      onClick={() => toggleYear(yearData.year)}
                    >
                      <div className="year-header-left">
                        <span className="year-name">
                          {yearData.year}
                          {yearData.isCurrentYear && " (YTD)"}
                        </span>
                        <span className="year-total">
                          $
                          {yearData.total.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                      <span className="year-arrow">
                        {expandedYears.has(yearData.year) ? "▼" : "▶"}
                      </span>
                    </div>
                    {expandedYears.has(yearData.year) && (
                      <div className="year-months">
                        <div className="months-grid">
                          {yearData.months.map((month, index) => (
                            <div key={index} className="month-item">
                              <div className="month-name">
                                {month.monthName}
                              </div>
                              <div className="month-amount">
                                $
                                {month.contribution.toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="ytd-section">
            <h2>Year-to-Date Summary</h2>
            <div className="user-prompt">
              <p>
                Please select or create a user to view your contribution
                summary.
              </p>
            </div>
          </div>
        )}

        {/* Retirement Impact Section */}
        {currentUser ? (
          <div className="retirement-impact-section">
            <h2>Retirement Impact Calculator</h2>
            <div className="impact-intro">
              <p>
                See how increasing your contribution rate affects your
                retirement savings at age {retirementAge}. Based on a {userAge}
                -year-old with a ${userSalary.toLocaleString()} salary, assuming
                a 7% average annual return.
              </p>
            </div>

            <div className="current-projection">
              <div className="projection-card">
                <div className="projection-label">
                  Current Projection (Age {retirementAge})
                </div>
                <div className="projection-value">
                  $
                  {currentRetirementSavings.toLocaleString("en-US", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                </div>
                <div className="projection-subtext">
                  At{" "}
                  {savedContributionAmount > 0
                    ? savedContributionType === "percentage"
                      ? `${savedContributionAmount.toFixed(2)}%`
                      : `${currentRate.toFixed(2)}% ($${Math.round(
                          savedContributionAmount
                        ).toLocaleString()} per ${(
                          savedSettings.payPeriod || "bi-weekly"
                        ).replace("-", " ")})`
                    : formData.contributionType === "percentage" &&
                      parseFloat(formData.employeeContribution) > 0
                    ? `${currentRate.toFixed(2)}%`
                    : `${mockContributionRate.toFixed(2)}%`}{" "}
                  contribution rate
                </div>
              </div>
            </div>

            <div className="impact-comparison">
              <h3>Impact of Increasing Your Contribution Rate</h3>
              <div className="impact-table">
                <div className="impact-header">
                  <div className="impact-col">Rate Increase</div>
                  <div className="impact-col">New Rate</div>
                  <div className="impact-col">Retirement Savings</div>
                  <div className="impact-col">Additional Savings</div>
                </div>
                {impactScenarios.map((scenario, index) => (
                  <div key={index} className="impact-row">
                    <div className="impact-col">
                      <span className="impact-badge">{scenario.label}</span>
                    </div>
                    <div className="impact-col">{scenario.newRate}%</div>
                    <div className="impact-col amount">
                      $
                      {scenario.newSavings.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                    <div className="impact-col amount positive">
                      +$
                      {scenario.difference.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="retirement-impact-section">
            <h2>Retirement Impact Calculator</h2>
            <div className="user-prompt">
              <p>
                Please select or create a user to view retirement impact
                calculations.
              </p>
            </div>
          </div>
        )}
      </>
    </div>
  );
}

export default Contribution401K;
