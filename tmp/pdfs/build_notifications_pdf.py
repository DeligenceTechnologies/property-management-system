from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


OUTPUT_PATH = "output/pdf/notifications-module-study-notes.pdf"


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.drawString(0.65 * inch, 0.45 * inch, "Property Management System - Notifications Module")
    canvas.drawRightString(7.55 * inch, 0.45 * inch, f"Page {doc.page}")
    canvas.restoreState()


def make_styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="TitleCustom", parent=styles["Title"], fontSize=24, leading=30, textColor=colors.HexColor("#0f172a"), spaceAfter=12))
    styles.add(ParagraphStyle(name="HeadingCustom", parent=styles["Heading1"], fontSize=15, leading=19, textColor=colors.HexColor("#5b21b6"), spaceBefore=13, spaceAfter=7))
    styles.add(ParagraphStyle(name="SubHeadingCustom", parent=styles["Heading2"], fontSize=12, leading=15, textColor=colors.HexColor("#0f766e"), spaceBefore=8, spaceAfter=4))
    styles.add(ParagraphStyle(name="BodyCustom", parent=styles["BodyText"], fontSize=9.2, leading=13.2, textColor=colors.HexColor("#334155"), spaceAfter=5))
    styles.add(ParagraphStyle(name="TableHeader", parent=styles["BodyText"], fontName="Helvetica-Bold", fontSize=7.4, leading=9.4, textColor=colors.HexColor("#312e81")))
    styles.add(ParagraphStyle(name="TableCell", parent=styles["BodyText"], fontSize=7.0, leading=9.2, textColor=colors.HexColor("#0f172a")))
    return styles


def p(text, styles, style="BodyCustom"):
    return Paragraph(text, styles[style])


def bullets(items, styles):
    return [p(f"- {item}", styles) for item in items]


def code(text, styles):
    return Preformatted(text, ParagraphStyle(name="Code", fontName="Courier", fontSize=7.5, leading=10, textColor=colors.HexColor("#111827"), backColor=colors.HexColor("#f8fafc"), borderColor=colors.HexColor("#e2e8f0"), borderWidth=0.5, borderPadding=6))


def wrapped_table(rows, widths, styles):
    wrapped = []
    for row_index, row in enumerate(rows):
        style = styles["TableHeader"] if row_index == 0 else styles["TableCell"]
        wrapped.append([Paragraph(str(cell), style) for cell in row])
    table = Table(wrapped, colWidths=widths, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#ede9fe")),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return table


def build():
    styles = make_styles()
    doc = SimpleDocTemplate(OUTPUT_PATH, pagesize=A4, leftMargin=0.62 * inch, rightMargin=0.62 * inch, topMargin=0.62 * inch, bottomMargin=0.62 * inch)
    story = []

    story.append(p("Notifications Module - Study Notes", styles, "TitleCustom"))
    story.append(p("React, Redux Toolkit, Supabase, Tailwind CSS, and React Router", styles))
    story.append(p("Goal of this phase: remove Document Date from the selected-tenant document workflow, add manager-created tenant notifications, add a tenant Notifications page, secure the data with Supabase RLS, and document the architecture for learning.", styles))

    story.append(p("What Changed", styles, "HeadingCustom"))
    story.extend(bullets([
        "Removed Document Date from the selected tenant document modal, form state, table column, and selected-tenant upload metadata.",
        "Added a fixed-height scrollable Documents card on the selected tenant details page.",
        "Added a Notifications card below Documents on /manager/tenants/:tenantId.",
        "Added create, edit, delete, visible-to-tenant, and refresh flows for selected tenant notifications.",
        "Added a tenant Notifications page at /tenant/notifications.",
        "Added tenant sidebar Notifications link.",
        "Added notificationService.js to keep Supabase logic out of visual components.",
        "Added notifications-module.sql for notifications, notification_reads, constraints, helper functions, and RLS policies.",
    ], styles))

    story.append(p("What Was Intentionally Not Changed", styles, "HeadingCustom"))
    story.extend(bullets([
        "Login, dashboard, profile layout, and Manage Tenants list design were not redesigned.",
        "No full manager Notifications page was created in this phase.",
        "No Email, SMS, Make.com, or realtime notification automation was added.",
        "The database document_date column was not dropped because other or future document modules may still use it.",
        "No notificationSlice was added because notification state is still local to one page or card.",
    ], styles))

    story.append(p("Recommended File Study Order", styles, "HeadingCustom"))
    study_rows = [
        ["No.", "File", "Why now", "Connects to", "Practice task"],
        ["1", "supabase/notifications-module.sql", "Understand tables, foreign keys, constraints, and RLS first.", "Supabase Auth, profiles, React services", "Explain each policy in your own words."],
        ["2", "src/services/notificationService.js", "Learn every Supabase notification function.", "Manager and tenant notification UI", "Trace one create and one read action."],
        ["3", "src/components/tenants/TenantDocumentsSection.jsx", "See Document Date removal and fixed-height scroll.", "ManagerDocumentUploadModal, documentService", "Add six documents and test internal scroll."],
        ["4", "src/pages/Manager/Tenants/TenantDetails.jsx", "See where documents and notifications connect.", "TenantDetailsForm, TenantDocumentsSection, TenantNotificationSection", "Find the render order."],
        ["5", "src/components/notifications/ManagerNotificationModal.jsx", "Understand controlled modal, create/edit mode, and stopPropagation.", "TenantNotificationSection", "Open edit mode and inspect prefilled values."],
        ["6", "src/components/notifications/TenantNotificationSection.jsx", "Understand selected tenant notifications and local state.", "notificationService, NotificationTable, modal", "Create, edit, delete one notification."],
        ["7", "src/components/notifications/NotificationTable.jsx and NotificationRow.jsx", "Understand map(), props, actions, sticky header, and scroll.", "TenantNotificationSection", "Add a new visible column label."],
        ["8", "src/routes/AppRoutes.jsx", "Understand the tenant Notifications route.", "TenantNotifications page", "Point to the route path."],
        ["9", "src/components/layout/PortalLayout.jsx", "Understand tenant sidebar addition.", "React Router NavLink", "Check active link behavior."],
        ["10", "src/pages/Tenant/Notifications/TenantNotifications.jsx", "Understand personal plus building notification loading.", "Redux profile, filters, read actions", "Mark one and all as read."],
        ["11", "src/components/notifications/TenantNotificationFilters.jsx", "Understand filter controlled inputs.", "TenantNotifications page", "Add a read/unread filter later."],
        ["12", "src/components/notifications/TenantNotificationList.jsx and NotificationBadge.jsx", "Understand badges, read status display, and tenant actions.", "TenantNotifications page", "Change one badge color."],
    ]
    story.append(wrapped_table(study_rows, [0.38 * inch, 1.55 * inch, 1.65 * inch, 1.45 * inch, 1.25 * inch], styles))

    story.append(PageBreak())
    story.append(p("Document Date Removal", styles, "HeadingCustom"))
    story.append(p("Document Date was removed only from the selected tenant manager document workflow. Upload Date remains because Supabase creates uploaded_at automatically when a file is uploaded. The generic document_date database column remains in place because deleting columns early can break older rows or future document features.", styles))
    story.extend(bullets([
        "Removed documentDate from selected tenant upload form state.",
        "Removed Document Date input from ManagerDocumentUploadModal.",
        "Removed Document Date column from the selected tenant Documents table.",
        "Removed document_date from uploadDocumentForSelectedTenant metadata.",
        "Kept document_date in the generic uploadDocument function for existing/future document flows.",
    ], styles))

    story.append(p("New Notification Architecture", styles, "HeadingCustom"))
    story.append(p("The notification system has two target types. A personal notification belongs to one tenant through tenant_id. A building notification belongs to all tenants whose profiles.building_id matches notifications.building_id. The tenant page supports both now, even though the manager building-wide composer is planned for later.", styles))
    story.append(code("notifications\n  id, title, message, notification_type, scope\n  tenant_id for personal\n  building_id for building\n  visible_to_tenant\n\nnotification_reads\n  notification_id\n  tenant_id\n  read_at", styles))

    story.append(p("Personal vs Building Notifications", styles, "HeadingCustom"))
    story.extend(bullets([
        "Personal: scope is personal and tenant_id must contain the selected tenant id.",
        "Building: scope is building and building_id must contain the target building id.",
        "A row should not require both tenant_id and building_id.",
        "The SQL check constraint enforces the correct target for each scope.",
    ], styles))

    story.append(p("Why notification_reads Is Separate", styles, "HeadingCustom"))
    story.append(p("A single is_read column on notifications would be wrong for building notifications. If one tenant marks a building notice as read, another tenant should still see it as unread. notification_reads stores one read row per tenant per notification, so read status belongs to the tenant, not the notification itself.", styles))

    story.append(PageBreak())
    story.append(p("Supabase Tables and Constraints", styles, "HeadingCustom"))
    table_rows = [
        ["Table", "Field/constraint", "Purpose"],
        ["notifications", "title text not null, max 150", "Short heading shown in manager and tenant UI."],
        ["notifications", "message text not null, max 2000", "Full message body."],
        ["notifications", "notification_type text not null", "Badge/filter category like Payment or Maintenance."],
        ["notifications", "scope check personal/building", "Controls whether tenant_id or building_id is used."],
        ["notifications", "tenant_id nullable", "Required only for personal notifications."],
        ["notifications", "building_id text nullable", "Required only for building notifications; matches existing profiles.building_id text."],
        ["notifications", "visible_to_tenant boolean", "False keeps a notification manager-only."],
        ["notification_reads", "unique(notification_id, tenant_id)", "Prevents duplicate read rows per tenant."],
    ]
    story.append(wrapped_table(table_rows, [1.2 * inch, 2.0 * inch, 3.1 * inch], styles))

    story.append(p("RLS Policies", styles, "HeadingCustom"))
    story.extend(bullets([
        "Managers can create, read, update, and delete notifications.",
        "Manager personal notification insert/update must target a profile row with role tenant.",
        "Tenants can read visible personal notifications where tenant_id equals auth.uid().",
        "Tenants can read visible building notifications where building_id matches their profile building_id.",
        "Tenants cannot update or delete notification content because no tenant update/delete policy exists.",
        "Tenants can insert/update/delete notification_reads rows only for their own tenant_id.",
        "Existing policies are not replaced except where this new module owns notifications tables.",
    ], styles))

    story.append(p("Storage Impact", styles, "HeadingCustom"))
    story.append(p("Notifications do not upload files, so Supabase Storage policies were not changed. The only storage-related change in this phase is that selected-tenant document cards now scroll internally and Document Date was removed from that manager upload flow.", styles))

    story.append(PageBreak())
    story.append(p("Files Created", styles, "HeadingCustom"))
    created_rows = [
        ["File", "Why it exists"],
        ["supabase/notifications-module.sql", "Creates notification tables, constraints, helper functions, and RLS policies."],
        ["src/services/notificationService.js", "Keeps Supabase notification queries out of UI components."],
        ["src/components/notifications/NotificationBadge.jsx", "Reusable badges for scope, type, read/unread, visible labels."],
        ["src/components/notifications/ManagerNotificationModal.jsx", "Manager create/edit modal with validation and stopPropagation."],
        ["src/components/notifications/NotificationTable.jsx", "Scrollable manager selected-tenant notification table."],
        ["src/components/notifications/NotificationRow.jsx", "One manager notification row with edit/delete actions."],
        ["src/components/notifications/TenantNotificationSection.jsx", "Manager selected-tenant notification card."],
        ["src/components/notifications/TenantNotificationFilters.jsx", "Tenant page filters for scope and type."],
        ["src/components/notifications/TenantNotificationList.jsx", "Tenant-visible notification list with Mark as Read action."],
        ["src/pages/Tenant/Notifications/TenantNotifications.jsx", "Tenant Notifications page for personal/building updates."],
    ]
    story.append(wrapped_table(created_rows, [2.4 * inch, 3.9 * inch], styles))

    story.append(p("Files Modified", styles, "HeadingCustom"))
    modified_rows = [
        ["File", "Change"],
        ["src/components/tenants/TenantDocumentsSection.jsx", "Removed Document Date and added fixed-height scrollable table."],
        ["src/components/tenants/ManagerDocumentUploadModal.jsx", "Removed Document Date input."],
        ["src/services/documentService.js", "Removed document_date from selected-tenant upload metadata only."],
        ["src/pages/Manager/Tenants/TenantDetails.jsx", "Added TenantNotificationSection after Documents."],
        ["src/routes/AppRoutes.jsx", "Added /tenant/notifications route."],
        ["src/components/layout/PortalLayout.jsx", "Added tenant sidebar Notifications link with BellRing icon."],
    ]
    story.append(wrapped_table(modified_rows, [2.4 * inch, 3.9 * inch], styles))

    story.append(PageBreak())
    story.append(p("Folder and Route Structure", styles, "HeadingCustom"))
    story.append(code("src/components/notifications/\n  ManagerNotificationModal.jsx\n  NotificationBadge.jsx\n  NotificationRow.jsx\n  NotificationTable.jsx\n  TenantNotificationFilters.jsx\n  TenantNotificationList.jsx\n  TenantNotificationSection.jsx\n\nsrc/pages/Tenant/Notifications/\n  TenantNotifications.jsx\n\nsrc/services/\n  notificationService.js\n\nsupabase/\n  notifications-module.sql", styles))
    story.extend(bullets([
        "/manager/tenants/:tenantId shows Tenant Details, Documents, and Notifications.",
        "/tenant/notifications shows tenant-visible personal and building notifications.",
        "Tenant sidebar order is Dashboard, Documents, Notifications, Profile.",
        "Manager sidebar remains unchanged; selected tenant notifications live inside tenant details.",
    ], styles))

    story.append(p("File Dependency Diagram", styles, "HeadingCustom"))
    story.append(code("AppRoutes.jsx\n  -> TenantNotifications.jsx\n      -> PortalLayout.jsx\n      -> TenantNotificationFilters.jsx\n      -> TenantNotificationList.jsx\n      -> notificationService.js\n          -> supabaseClient.js\n\nTenantDetails.jsx\n  -> TenantDetailsForm.jsx\n  -> TenantDocumentsSection.jsx\n      -> ManagerDocumentUploadModal.jsx\n      -> documentService.js\n  -> TenantNotificationSection.jsx\n      -> ManagerNotificationModal.jsx\n      -> NotificationTable.jsx\n          -> NotificationRow.jsx\n              -> NotificationBadge.jsx\n      -> notificationService.js\n\nnotifications-module.sql\n  -> notifications table\n  -> notification_reads table\n  -> RLS policies", styles))

    story.append(PageBreak())
    story.append(p("Manager Selected Tenant Notification Flow", styles, "HeadingCustom"))
    story.extend(bullets([
        "Manager opens /manager/tenants/:tenantId.",
        "TenantDetails loads the selected tenant from the route id.",
        "TenantNotificationSection receives the tenant object as a prop.",
        "The section calls getNotificationsForSelectedTenant(tenant.id).",
        "Add Notification opens ManagerNotificationModal without changing route.",
        "Create uses scope personal and tenant.id automatically.",
    ], styles))

    story.append(p("Create, Edit, Delete Flows", styles, "HeadingCustom"))
    story.extend(bullets([
        "Create: validate title, message, type; insert notification; close modal; refresh list; show success.",
        "Edit: open same modal with existing values; update row; close modal; refresh list; show success.",
        "Delete: confirm with window.confirm; delete row; refresh list; show success.",
        "Buttons are disabled while save/delete is running.",
        "Modal cannot close during active save.",
    ], styles))

    story.append(p("Tenant Visible Notification Flow", styles, "HeadingCustom"))
    story.extend(bullets([
        "Tenant opens /tenant/notifications.",
        "Page reads currentProfile from Redux authSlice.",
        "notificationService loads visible personal notifications for currentProfile.id.",
        "It also loads visible building notifications for currentProfile.building_id.",
        "RLS repeats the same security logic, so another tenant's data stays blocked.",
        "Notifications refresh on page load and after read actions. Realtime updates are not added in this phase.",
    ], styles))

    story.append(p("Read Status and Mark All Flow", styles, "HeadingCustom"))
    story.extend(bullets([
        "Read rows are loaded from notification_reads after visible notifications are loaded.",
        "A notification is unread when no read row exists for that tenant.",
        "Mark as Read upserts one notification_reads row.",
        "Mark All as Read upserts rows for all unread loaded notifications.",
        "The unique constraint prevents duplicate read rows.",
    ], styles))

    story.append(PageBreak())
    story.append(p("Scrollable Cards and Sticky Headers", styles, "HeadingCustom"))
    story.append(p("The selected tenant Documents and Notifications cards use internal scroll areas. This means the card shows about five rows and then scrolls inside the card instead of making the whole page endlessly tall. Sticky headers keep column names visible while the rows scroll.", styles))
    story.append(code("div className=\"max-h-[420px] overflow-auto\"\nthead className=\"sticky top-0 z-10 bg-slate-50\"", styles))

    story.append(p("Local State vs Redux", styles, "HeadingCustom"))
    story.append(p("No notificationSlice was added. A slice is not required yet because selected tenant notifications, modal state, filters, loading states, and read actions are local to one card or page. A notificationSlice becomes useful later if a global unread count appears in the header, realtime updates sync across pages, or many pages need the same cached notifications.", styles))

    story.append(p("Service Layer Explanation", styles, "HeadingCustom"))
    story.extend(bullets([
        "Visual components render forms, cards, rows, and messages.",
        "notificationService.js talks to Supabase tables.",
        "This separation makes UI components easier to read and test.",
        "It also keeps security-related query logic in one place.",
    ], styles))

    story.append(p("New React and JavaScript Concepts", styles, "HeadingCustom"))
    story.extend(bullets([
        "Controlled modal forms store every input value in React state.",
        "stopPropagation prevents clicks inside a modal from closing the backdrop.",
        "useEffect synchronizes a page with loaded auth state or selected tenant id.",
        "useMemo derives filtered notifications and type lists efficiently.",
        "Array.map renders rows and list items from notification objects.",
        "Array.filter applies local filters for scope and type.",
        "Boolean checkboxes store true/false values like visible_to_tenant.",
    ], styles))

    story.append(PageBreak())
    story.append(p("New Supabase Concepts", styles, "HeadingCustom"))
    story.extend(bullets([
        "Check constraints validate allowed scope and required target fields.",
        "RLS select policies decide which rows each role can read.",
        "RLS insert/update/delete policies decide who can mutate rows.",
        "SECURITY DEFINER helper functions prevent profile policy recursion.",
        "Upsert with onConflict handles Mark as Read safely.",
        "Separate read table supports different read states per tenant.",
    ], styles))

    story.append(p("Common Mistakes", styles, "HeadingCustom"))
    mistakes = [
        ["Mistake", "Why it breaks", "Fix"],
        ["Using is_read on notifications", "Read state becomes global for all tenants.", "Use notification_reads."],
        ["Asking manager to select tenant again", "Selected tenant already comes from route.", "Use tenant.id from TenantDetails."],
        ["React-only filtering", "Users can bypass UI.", "Use RLS policies too."],
        ["Forgetting visible_to_tenant", "Hidden manager notes can appear to tenants.", "Filter in UI and RLS."],
        ["No check constraint", "Rows can have both tenant_id and building_id.", "Use scope target constraint."],
        ["No internal scroll", "Long tables make page too tall.", "Use max-h and overflow-auto."],
    ]
    story.append(wrapped_table(mistakes, [1.7 * inch, 2.2 * inch, 2.4 * inch], styles))

    story.append(p("Interview Questions", styles, "HeadingCustom"))
    story.extend(bullets([
        "Why is notification_reads separate from notifications?",
        "How does RLS protect hidden manager-only notifications?",
        "What is the difference between personal and building scope?",
        "Why did we avoid notificationSlice in this phase?",
        "How does useParams help selected tenant pages?",
        "Why should Supabase logic stay in service files?",
        "What does stopPropagation do in a modal?",
    ], styles))

    story.append(p("Practice Exercises", styles, "HeadingCustom"))
    story.extend(bullets([
        "Create one visible personal notification and verify it appears for the right tenant.",
        "Create one hidden personal notification and verify the tenant cannot see it.",
        "Insert a building notification in Supabase and test tenants from same/different buildings.",
        "Mark one notification as read and inspect notification_reads.",
        "Mark all as read and confirm no duplicate rows are created.",
        "Add a read/unread filter locally on the tenant page.",
    ], styles))

    story.append(PageBreak())
    story.append(p("Testing Results", styles, "HeadingCustom"))
    story.extend(bullets([
        "Document Date removed from selected tenant document modal and selected tenant document table.",
        "Selected tenant document upload still builds successfully.",
        "Documents card and Notifications card use fixed-height internal scroll containers.",
        "Manager create/edit/delete notification flows are implemented.",
        "Tenant page loads personal and building notification types through service layer.",
        "Tenant Mark as Read and Mark All as Read write to notification_reads.",
        "npm run lint passed.",
        "npm run build passed. Vite reported only the existing large chunk warning.",
    ], styles))

    story.append(p("Final Summary", styles, "HeadingCustom"))
    story.append(p("This phase added a secure notification module while keeping the app architecture clean. React handles UI and local state, Redux keeps only auth/profile data, service files communicate with Supabase, and RLS enforces real security. The selected tenant page now has Details, Documents, and Notifications, while tenants have their own Notifications page for visible personal and building updates.", styles))

    doc.build(story, onFirstPage=footer, onLaterPages=footer)


if __name__ == "__main__":
    build()
