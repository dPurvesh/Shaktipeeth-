import re

with open("src/pages/AdminDashboard.tsx", "r", encoding="utf-8") as f:
    code = f.read()

# The parts of the file
part_top = code[:code.find("  return (\n    <>")]

# We extract sections by regex or string matching.
# 1. Overview KPIs
start_kpis = code.find("<section className=\"bg-mist py-12 contrast-surface\">")
end_kpis = code.find("</section>", start_kpis) + 10
kpis_html = code[start_kpis:end_kpis]

# 2. Manage Trials
start_trials = code.find("<section className=\"py-16\">\n        <div className=\"container-page grid gap-8 xl:grid-cols-[1.1fr_0.9fr]\">")
end_trials = code.find("</section>", start_trials) + 10
trials_html = code[start_trials:end_trials]

# 3. Analytics
start_analytics = code.find("<section className=\"bg-mist py-16 contrast-surface\">\n        <div className=\"container-page\">\n          <SectionHeader eyebrow=\"Analytics\"")
end_analytics = code.find("</section>", start_analytics) + 10
analytics_html = code[start_analytics:end_analytics]

# 4. Manage Users & Submissions (Memberships, Verifications, Patients, Applications)
# 5. Content Management (Content, Proposals, Events)
start_users_content = code.find("<section className=\"py-16\">\n        <div className=\"container-page grid gap-8 lg:grid-cols-2\">")
end_users_content = code.find("</section>", start_users_content) + 10

# We need to split the inner parts.
users_content_html = code[start_users_content:end_users_content]

# Inner extractions:
# Memberships
m_start = users_content_html.find("<div className=\"mt-6 space-y-4\">")
m_end = users_content_html.find("<div className=\"mt-6 grid gap-3\">", m_start)
memberships_html = users_content_html[m_start:m_end]

# Verifications
v_start = users_content_html.find("<div className=\"mt-6 grid gap-3\">\n              <h3 className=\"font-bold text-navy\">Stakeholder Verification Queue</h3>")
v_end = users_content_html.find("<div className=\"mt-6 grid gap-3\">\n              <h3 className=\"font-bold text-navy\">Recent Patients</h3>", v_start)
verifications_html = users_content_html[v_start:v_end]

# Patients
p_start = users_content_html.find("<div className=\"mt-6 grid gap-3\">\n              <h3 className=\"font-bold text-navy\">Recent Patients</h3>")
p_end = users_content_html.find("<div className=\"mt-6 grid gap-3\">\n              <h3 className=\"font-bold text-navy\">Recent Trial Applications</h3>", p_start)
patients_html = users_content_html[p_start:p_end]

# Applications
a_start = users_content_html.find("<div className=\"mt-6 grid gap-3\">\n              <h3 className=\"font-bold text-navy\">Recent Trial Applications</h3>")
a_end = users_content_html.find("</div>\n\n          <div className=\"contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm\">", a_start)
applications_html = users_content_html[a_start:a_end]

# Content Items
c_start = users_content_html.find("<h2 className=\"text-2xl font-bold text-navy\">Content Management</h2>")
c_end = users_content_html.find("<div className=\"mt-8 grid gap-4\">\n              <h3 className=\"font-bold text-navy\">Stakeholder Trial Proposals</h3>", c_start)
content_html = users_content_html[c_start:c_end]

# Proposals
prop_start = users_content_html.find("<div className=\"mt-8 grid gap-4\">\n              <h3 className=\"font-bold text-navy\">Stakeholder Trial Proposals</h3>")
prop_end = users_content_html.find("<div className=\"mt-8 grid gap-4\">\n              <h3 className=\"font-bold text-navy\">Contact & Event Queue</h3>", prop_start)
proposals_html = users_content_html[prop_start:prop_end]

# Events
e_start = users_content_html.find("<div className=\"mt-8 grid gap-4\">\n              <h3 className=\"font-bold text-navy\">Contact & Event Queue</h3>")
e_end = users_content_html.find("</div>\n          </div>\n        </div>\n      </section>")
events_html = users_content_html[e_start:e_end]

# Now assemble the new layout
new_layout = f"""  return (
    <>
      <div className="bg-white border-b border-slate-200 sticky top-[5rem] z-40 shadow-sm">
        <div className="container-page">
          <nav className="flex space-x-8 overflow-x-auto scrollbar-hide" aria-label="Admin Tabs">
            {{TABS.map((tab) => (
              <button
                key={{tab.id}}
                onClick={{() => setActiveTab(tab.id)}}
                className={{`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-bold transition-colors ${{
                  activeTab === tab.id
                    ? "border-teal text-teal"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                }}`}}
              >
                {{tab.label}}
              </button>
            ))}}
          </nav>
        </div>
      </div>

      <div className="min-h-[60vh] pb-16">
        {{activeTab === "overview" && (
          <div className="animate-in fade-in duration-300 pt-8">
            {kpis_html}
            {analytics_html}
          </div>
        )}}

        {{activeTab === "trials" && (
          <div className="animate-in fade-in duration-300 pt-8">
            {trials_html}
            <section className="py-8">
              <div className="container-page">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
                  {proposals_html}
                </div>
              </div>
            </section>
          </div>
        )}}

        {{activeTab === "users" && (
          <div className="animate-in fade-in duration-300 pt-8">
            <section className="py-8">
              <div className="container-page">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm max-w-5xl mx-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-navy">Manage Users & Approvals</h2>
                    <button
                      type="button"
                      onClick={{refreshAdminSummary}}
                      disabled={{adminDataLoading}}
                      className="focus-ring rounded-md border border-slate-300 px-4 py-2 font-bold text-navy hover:border-teal disabled:cursor-wait disabled:opacity-70 text-sm"
                    >
                      {{adminDataLoading ? "Refreshing..." : "Refresh submissions"}}
                    </button>
                  </div>
                  {verifications_html}
                  <div className="mt-8 pt-8 border-t border-slate-100">
                    {patients_html}
                  </div>
                  <div className="mt-8 pt-8 border-t border-slate-100">
                    {applications_html}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}}

        {{activeTab === "memberships" && (
          <div className="animate-in fade-in duration-300 pt-8">
            <section className="py-8">
              <div className="container-page">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
                  <h2 className="text-2xl font-bold text-navy mb-6">Membership Management</h2>
                  <div className="mb-8">
                    <h3 className="font-bold text-navy mb-4">Membership Requests</h3>
                    {memberships_html}
                  </div>
                  <div className="mt-8 pt-8 border-t border-slate-100">
                    {events_html}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}}

        {{activeTab === "content" && (
          <div className="animate-in fade-in duration-300 pt-8">
            <section className="py-8">
              <div className="container-page">
                <div className="contrast-panel rounded-md border border-slate-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
                  {content_html}
                </div>
              </div>
            </section>
          </div>
        )}}
      </div>
    </>
  );
}}
"""

with open("src/pages/AdminDashboard.tsx", "w", encoding="utf-8") as f:
    f.write(part_top + new_layout)
