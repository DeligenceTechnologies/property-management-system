from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path("/Users/nikhilbansal/property-management-system")
OUTPUT = ROOT / "output/pdf/buildings-module-study-notes.pdf"


def build_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="CoverTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=28,
            leading=34,
            textColor=colors.HexColor("#0f172a"),
            alignment=TA_CENTER,
            spaceAfter=18,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CoverSub",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=12,
            leading=18,
            textColor=colors.HexColor("#475569"),
            alignment=TA_CENTER,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="SectionTitle",
            parent=styles["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=21,
            textColor=colors.HexColor("#4c1d95"),
            spaceBefore=14,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="SubTitle",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            textColor=colors.HexColor("#064e3b"),
            spaceBefore=10,
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Body",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.4,
            leading=14,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Small",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=8.2,
            leading=12,
            textColor=colors.HexColor("#475569"),
        )
    )
    styles.add(
        ParagraphStyle(
            name="CodeBlock",
            parent=styles["Code"],
            fontName="Courier",
            fontSize=7.4,
            leading=10,
            textColor=colors.HexColor("#111827"),
            backColor=colors.HexColor("#f8fafc"),
            borderColor=colors.HexColor("#e2e8f0"),
            borderWidth=0.5,
            borderPadding=6,
            spaceBefore=4,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableHead",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=8.2,
            leading=11,
            textColor=colors.white,
            alignment=TA_LEFT,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableCell",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=7.8,
            leading=10.5,
            textColor=colors.HexColor("#1e293b"),
        )
    )
    return styles


def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#e2e8f0"))
    canvas.line(doc.leftMargin, 0.55 * inch, letter[0] - doc.rightMargin, 0.55 * inch)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.drawString(doc.leftMargin, 0.35 * inch, "Property Management System - Buildings Module Study Notes")
    canvas.drawRightString(letter[0] - doc.rightMargin, 0.35 * inch, f"Page {doc.page}")
    canvas.restoreState()


def para(text, styles, style="Body"):
    return Paragraph(text, styles[style])


def bullets(items, styles):
    return ListFlowable(
        [ListItem(para(item, styles), leftIndent=12) for item in items],
        bulletType="bullet",
        leftIndent=16,
        bulletFontName="Helvetica",
        bulletFontSize=7,
    )


def table(rows, styles, widths):
    data = []
    for index, row in enumerate(rows):
        style_name = "TableHead" if index == 0 else "TableCell"
        data.append([para(cell, styles, style_name) for cell in row])

    result = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
    result.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4c1d95")),
                ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e2e8f0")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return result


def section(story, title, body, styles):
    story.append(para(title, styles, "SectionTitle"))
    if isinstance(body, list):
        story.append(bullets(body, styles))
    else:
        story.append(para(body, styles))


def build_pdf():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    styles = build_styles()
    doc = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=letter,
        rightMargin=0.58 * inch,
        leftMargin=0.58 * inch,
        topMargin=0.62 * inch,
        bottomMargin=0.72 * inch,
    )

    story = []
    story.append(Spacer(1, 1.1 * inch))
    story.append(para("Buildings Module Study Notes", styles, "CoverTitle"))
    story.append(para("Property Management System", styles, "CoverSub"))
    story.append(
        para(
            "A beginner-friendly guide to the new manager Building page, building-wide documents, building-wide notifications, Supabase constraints, and RLS.",
            styles,
            "CoverSub",
        )
    )
    story.append(Spacer(1, 0.35 * inch))
    story.append(
        table(
            [
                ["Topic", "Result"],
                ["Frontend", "React components, route, sidebar item, two-column building cards, local modal state, and activity table."],
                ["Backend", "Supabase SQL migration for scope, target_all_buildings, constraints, RLS, and storage access."],
                ["Verification", "npm run lint passed. npm run build passed with the existing Vite chunk-size warning."],
            ],
            styles,
            [1.45 * inch, 4.75 * inch],
        )
    )
    story.append(PageBreak())

    section(
        story,
        "1. Goal Of This Phase",
        "Add a manager-only Building module without creating a full building database management system yet. Managers can target Building A, B, C, D, or All Buildings when creating documents and notifications.",
        styles,
    )
    section(
        story,
        "2. What Was Added",
        [
            "A new manager sidebar item named Building.",
            "A new route: /manager/buildings.",
            "Four building cards rendered with map().",
            "A building notification modal with default clicked-building selection.",
            "A building document upload modal with no tenant, floor, or flat fields.",
            "Tenant document and notification visibility for personal, building, and all-building rows.",
            "Manager selected tenant tables now show personal and building rows with scope labels.",
            "Recent Building Activity now reads real building documents and notifications.",
            "A Supabase migration with constraints, helper functions, RLS, and storage policy updates.",
        ],
        styles,
    )
    section(
        story,
        "3. What Was Not Changed",
        [
            "No building creation, edit, or delete UI was added.",
            "No floor management or unit management was added.",
            "No payments, maintenance, login redesign, or Make.com automation was added.",
            "Redux auth/profile stayed as-is. Building modals use local component state.",
        ],
        styles,
    )

    story.append(para("4. Buildings Page Architecture", styles, "SectionTitle"))
    story.append(
        para(
            "The page is split into a small service layer, reusable components, and one page container. The service layer owns building data and Supabase calls. Components own display pieces such as cards, modals, and the activity table. ManageBuildings.jsx connects them together.",
            styles,
        )
    )
    story.append(
        para(
            "Architecture diagram:",
            styles,
            "SubTitle",
        )
    )
    story.append(
        para(
            "PortalLayout.jsx -> AppRoutes.jsx -> ManageBuildings.jsx -> BuildingCard.jsx, BuildingNotificationModal.jsx, BuildingDocumentModal.jsx, BuildingActivityTable.jsx -> buildingService.js, documentService.js, notificationService.js -> Supabase.",
            styles,
            "CodeBlock",
        )
    )

    sections = [
        (
            "5. Four Building Cards Explanation",
            "The buildings are currently static A, B, C, and D. They live in buildingService.js so later the page can fetch buildings from Supabase without rewriting the page layout.",
        ),
        (
            "6. BuildingCard Reuse",
            "BuildingCard.jsx receives building, onAddNotification, and onAddDocument as props. ManageBuildings.jsx maps over the building array and renders one card for each building.",
        ),
        (
            "7. Add Notification Modal Flow",
            "Clicking Add Notification sets the modal form targetBuilding to the clicked card id, opens the modal, validates title, message, type, and target, then calls createBuildingNotification().",
        ),
        (
            "8. Add Document Modal Flow",
            "Clicking Add Document sets the default target building, opens the modal, validates document name, document type, target, and file, then calls uploadBuildingDocument().",
        ),
        (
            "9. Default Building Selection Flow",
            "When a card is clicked, the clicked building id is copied into local form state. The select control reads from that state, so Building B opens with Building B selected.",
        ),
        (
            "10. All Buildings Architecture",
            "All Buildings uses one row with scope = building, building_id = null, and target_all_buildings = true. This avoids creating duplicate rows for A, B, C, and D.",
        ),
        (
            "11. Personal Vs Building Document Scope",
            "Personal documents use tenant_id and belong to one tenant. Building documents use building_id or target_all_buildings and have tenant_id as null.",
        ),
        (
            "12. Personal Vs Building Notification Scope",
            "Personal notifications use tenant_id. Building notifications use building_id for one building or target_all_buildings for every building.",
        ),
        (
            "13. Supabase Schema Changes",
            "The migration adds profile building fields if missing, documents.scope, documents.target_all_buildings, and notifications.target_all_buildings.",
        ),
        (
            "14. New Constraints",
            "The constraints prevent invalid rows, such as a personal row without tenant_id or an all-buildings row with a building_id.",
        ),
        (
            "15. New RLS Policies",
            "Tenant policies allow visible personal rows, visible matching-building rows, and visible all-building rows. Manager policies allow manager control.",
        ),
    ]
    for title, body in sections:
        section(story, title, body, styles)

    story.append(PageBreak())
    story.append(para("16. Every New File Created", styles, "SectionTitle"))
    story.append(
        table(
            [
                ["File", "Why It Exists"],
                ["src/services/buildingService.js", "Keeps static building data and loads recent building document/notification activity outside the UI."],
                ["src/components/buildings/BuildingCard.jsx", "Reusable card for one building."],
                ["src/components/buildings/BuildingNotificationModal.jsx", "Popup for building notifications."],
                ["src/components/buildings/BuildingDocumentModal.jsx", "Popup for building document uploads."],
                ["src/components/buildings/BuildingActivityTable.jsx", "Recent activity section for building documents and building notifications."],
                ["src/pages/Manager/Buildings/ManageBuildings.jsx", "Manager page that controls cards, modals, activity loading, and service calls."],
                ["supabase/buildings-module.sql", "Database migration for building-wide scope, constraints, RLS, and storage access."],
            ],
            styles,
            [2.45 * inch, 3.75 * inch],
        )
    )

    story.append(para("17. Every Modified File", styles, "SectionTitle"))
    story.append(
        table(
            [
                ["File", "Change"],
                ["src/components/layout/PortalLayout.jsx", "Added manager-only Building sidebar link."],
                ["src/routes/AppRoutes.jsx", "Added /manager/buildings route."],
                ["src/services/documentService.js", "Added building upload, visible tenant document query, selected tenant building document query, and building replace flow."],
                ["src/services/notificationService.js", "Added building notification creation, all-building tenant visibility, and selected tenant building notification query."],
                ["src/pages/Tenant/Documents/TenantDocuments.jsx", "Loads personal plus building-visible documents with tenant property display details."],
                ["src/components/documents/DocumentTable.jsx", "Adds tenant-only Scope column."],
                ["src/components/documents/DocumentRow.jsx", "Shows Personal or Building badge, target detail, building, and flat values."],
                ["src/components/tenants/TenantDocumentsSection.jsx", "Shows selected tenant personal/building documents with Scope, Building, and Flat columns."],
                ["src/components/notifications/NotificationTable.jsx", "Adds Scope column for selected tenant notifications."],
                ["src/components/notifications/NotificationRow.jsx", "Shows personal/building notification scope and protects building-wide rows from tenant-page editing."],
                ["src/components/notifications/TenantNotificationSection.jsx", "Loads selected tenant personal/building/all-building notifications."],
                ["src/components/notifications/TenantNotificationList.jsx", "Shows Building A/B/C/D or All Buildings target detail."],
            ],
            styles,
            [2.45 * inch, 3.75 * inch],
        )
    )

    story.append(para("18. Why Each File Exists", styles, "SectionTitle"))
    story.append(
        bullets(
            [
                "Page files decide what screen appears.",
                "Component files keep repeated UI smaller and easier to learn.",
                "Service files keep Supabase code outside React JSX.",
                "Route files connect URLs to pages.",
                "SQL files document exact database changes instead of relying on dashboard clicks.",
            ],
            styles,
        )
    )

    story.append(para("19. Complete Folder Structure", styles, "SectionTitle"))
    story.append(
        para(
            "src/components/buildings contains the building UI pieces. src/pages/Manager/Buildings contains the manager page. src/services contains buildingService.js plus updated document and notification services. supabase contains buildings-module.sql.",
            styles,
            "CodeBlock",
        )
    )
    story.append(para("20. Complete Route Structure", styles, "SectionTitle"))
    story.append(
        para(
            "/ -> Login, /tenant -> Tenant dashboard, /tenant/documents -> Tenant documents, /tenant/notifications -> Tenant notifications, /tenant/profile -> Tenant profile, /manager -> Manager dashboard, /manager/buildings -> Manager buildings, /manager/documents -> Manager documents, /manager/tenants -> Tenant list, /manager/tenants/:tenantId -> Tenant details, /manager/profile -> Manager profile.",
            styles,
            "CodeBlock",
        )
    )

    for title, body in [
        ("21. Sidebar Changes", "Only managers see Building in the sidebar. Tenants still see Dashboard, Documents, Notifications, and Profile."),
        ("22. Building Document Upload Flow", "Manager chooses a target, uploads a file to Supabase Storage, then documentService inserts metadata into documents with scope = building."),
        ("23. Building Notification Flow", "Manager submits the modal, notificationService inserts a notification with scope = building and either building_id or target_all_buildings."),
        ("24. Tenant Document Visibility Flow", "TenantDocuments.jsx calls getVisibleDocumentsForCurrentTenant(). The frontend query asks for visible personal, matching-building, and all-building rows. Building-wide rows are enriched with the tenant profile building/floor/flat for display. RLS enforces the same access rule."),
        ("25. Tenant Notification Visibility Flow", "TenantNotifications.jsx uses getVisibleNotificationsForCurrentTenant(). That service includes personal, matching-building, and all-building notifications."),
        ("26. All Buildings Visibility Flow", "All-building rows have target_all_buildings = true. Every tenant can read them only when visible_to_tenant = true."),
        ("27. Local State Vs Redux Decision", "Redux is best for shared app state like logged-in user and profile. Building modal open state and temporary forms belong inside ManageBuildings.jsx because other pages do not need them."),
        ("28. Service Layer Explanation", "Services are functions that talk to Supabase. Keeping them outside components makes the UI easier to read and easier to test."),
        ("28A. Recent Building Activity", "buildingService.js now loads building-scope documents and notifications, converts both into one shared activity format, sorts by newest date, and shows the latest 10 rows."),
        ("28B. Manager Selected Tenant Tables", "The selected tenant documents and notifications sections now show rows that affect that tenant: personal rows, building rows for the tenant building, and all-building rows."),
    ]:
        section(story, title, body, styles)

    story.append(PageBreak())
    story.append(para("29. File Dependency Diagram", styles, "SectionTitle"))
    story.append(
        para(
            "main.jsx -> App.jsx -> AppRoutes.jsx -> ManageBuildings.jsx -> PortalLayout.jsx + building components -> services -> Supabase tables/storage. TenantDocuments.jsx -> DocumentTable.jsx -> DocumentRow.jsx -> documentService.js. TenantDetails.jsx -> TenantDocumentsSection.jsx + TenantNotificationSection.jsx -> documentService.js + notificationService.js.",
            styles,
            "CodeBlock",
        )
    )

    for title, items in [
        (
            "30. New React Concepts",
            [
                "Reusable components receive props from a parent.",
                "map() renders repeated cards from an array.",
                "useState stores modal state, form values, loading, success, and error messages.",
                "useEffect checks access and loads page data after auth is ready.",
                "stopPropagation() prevents modal inner clicks from closing the modal.",
            ],
        ),
        (
            "31. New JavaScript Concepts",
            [
                "Arrays store the static Building A/B/C/D configuration.",
                "Objects store form state such as title, type, and targetBuilding.",
                "Ternary expressions choose labels like Personal, Building, or All Buildings.",
                "async/await waits for Supabase calls before updating the UI.",
            ],
        ),
        (
            "32. New Supabase Concepts",
            [
                "Storage keeps the actual uploaded file bytes.",
                "The documents table stores searchable metadata and storage_path.",
                "RLS controls which rows each logged-in user can read or change.",
                "Constraints protect the database from impossible scope combinations.",
                "RPC/helper functions avoid recursive RLS when checking manager role or tenant building.",
            ],
        ),
        (
            "33. New Functions And Hooks",
            [
                "getBuildings() returns static building cards for this version.",
                "getBuildingActivity() loads real building document and notification activity.",
                "uploadBuildingDocument() uploads file bytes and inserts building document metadata.",
                "getVisibleDocumentsForCurrentTenant() loads personal, building, and all-building documents.",
                "getDocumentsForSelectedTenant() now loads personal, building, and all-building documents for a manager-selected tenant.",
                "createBuildingNotification() inserts building notifications.",
                "getVisibleNotificationsForCurrentTenant() loads personal, building, and all-building notifications.",
                "getNotificationsForSelectedTenant() now loads personal, building, and all-building notifications for a manager-selected tenant.",
            ],
        ),
        (
            "34. Common Mistakes",
            [
                "Forgetting tenant_id must be null for building documents.",
                "Creating four duplicate rows for All Buildings when one target_all_buildings row is enough.",
                "Filtering only in React and forgetting RLS.",
                "Using .single() when a query may return more than one row.",
                "Forgetting storage policy, which causes download or upload errors.",
                "Expecting building-wide rows to store tenant flat numbers. The UI should display tenant profile property details for those rows.",
                "Editing all-building notifications from a selected tenant page by mistake.",
            ],
        ),
        (
            "35. Interview Questions",
            [
                "Why did we keep building cards in local service data instead of Redux?",
                "What problem does target_all_buildings solve?",
                "Why does a building document have tenant_id = null?",
                "Why should tenant visibility be enforced by RLS, not only frontend filters?",
                "How does a reusable component reduce duplicate JSX?",
            ],
        ),
        (
            "36. Practice Exercises",
            [
                "Add a count of visible documents per building after a Supabase activity query exists.",
                "Add a simple date filter to Recent Building Activity after the activity table grows.",
                "Add a small badge on BuildingCard showing the building id.",
                "Write a test checklist for Building C document upload.",
                "Explain the difference between scope and target_all_buildings in your own words.",
            ],
        ),
        (
            "37. Testing Results",
            [
                "npm run lint passed.",
                "npm run build passed.",
                "Manager Building Recent Activity now loads real building documents and notifications.",
                "Manager selected tenant Documents now shows Personal/Building scope plus Building and Flat columns.",
                "Manager selected tenant Notifications now includes building and all-building notifications.",
                "Tenant Documents now displays tenant building and flat values for building-wide rows.",
                "Vite reported the existing chunk-size warning after build, but the production build completed successfully.",
            ],
        ),
        (
            "38. Final Summary",
            [
                "The Building module is now manager-only.",
                "The page uses static buildings now, but the service layer is ready for Supabase later.",
                "Managers can create building or all-building documents and notifications.",
                "Tenants can see visible personal, matching-building, and all-building content.",
                "Managers can now review the same building-wide rows inside selected tenant document and notification sections.",
                "Database constraints and RLS protect the real access rules.",
            ],
        ),
    ]:
        story.append(para(title, styles, "SectionTitle"))
        story.append(bullets(items, styles))

    story.append(PageBreak())
    story.append(para("Recommended File Study Order", styles, "SectionTitle"))
    study_rows = [["Step", "File", "Why Study Now", "Remember / Practice"]]
    study_steps = [
        ("1", "supabase/buildings-module.sql", "Start with the data rules: scope, building_id, target_all_buildings, constraints, and RLS.", "Practice: explain why all-buildings uses one row."),
        ("2", "src/services/buildingService.js", "Understand where static building cards and recent building activity come from before reading UI.", "Practice: trace one document row into an activity row."),
        ("3", "src/services/documentService.js", "See uploadBuildingDocument(), tenant visibility, and selected tenant building document visibility.", "Practice: trace where storage_path is created."),
        ("4", "src/services/notificationService.js", "See createBuildingNotification(), tenant visibility, and selected tenant building notification visibility.", "Practice: trace All Buildings notification visibility."),
        ("5", "src/components/layout/PortalLayout.jsx", "Understand how the Building sidebar link appears only for managers.", "Practice: explain role-based sidebar arrays."),
        ("6", "src/routes/AppRoutes.jsx", "See how /manager/buildings opens ManageBuildings.jsx.", "Practice: add a temporary route comment."),
        ("7", "src/components/buildings/BuildingCard.jsx", "Learn reusable card props and callback buttons.", "Practice: identify all props."),
        ("8", "src/components/buildings/BuildingActivityTable.jsx", "Understand how mixed document and notification activity is displayed in one table.", "Practice: explain why both row types use the same shape."),
        ("9", "src/components/buildings/BuildingNotificationModal.jsx", "Learn controlled inputs, default target building, and All Buildings.", "Practice: find the required fields."),
        ("10", "src/components/buildings/BuildingDocumentModal.jsx", "Learn file input plus building target selection.", "Practice: explain selectedFile."),
        ("11", "src/pages/Manager/Buildings/ManageBuildings.jsx", "Read the full page flow: access check, cards, map(), modals, validation, activity loading, and service calls.", "Practice: trace Add Document from click to success message."),
        ("12", "src/components/tenants/TenantDocumentsSection.jsx", "Understand how a selected tenant page shows personal and building documents together.", "Practice: identify the Scope, Building, and Flat display values."),
        ("13", "src/pages/Tenant/Documents/TenantDocuments.jsx", "Understand personal vs building document loading for the tenant portal.", "Practice: explain why currentProfile is needed."),
        ("14", "src/components/notifications/TenantNotificationList.jsx", "Understand personal/building badge and All Buildings label.", "Practice: explain read/unread display."),
    ]
    for step in study_steps:
        study_rows.append(list(step))
    story.append(
        table(
            study_rows,
            styles,
            [0.42 * inch, 1.75 * inch, 2.35 * inch, 1.65 * inch],
        )
    )

    doc.build(story, onFirstPage=footer, onLaterPages=footer)


if __name__ == "__main__":
    build_pdf()
