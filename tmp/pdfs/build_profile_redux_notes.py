from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


OUTPUT_PATH = "output/pdf/profile-redux-module-study-notes.pdf"


def add_section(story, title, body_items, styles):
    story.append(Paragraph(title, styles["SectionTitle"]))
    story.append(Spacer(1, 0.08 * inch))
    for item in body_items:
        story.append(Paragraph(f"- {item}", styles["BodyBullet"]))
    story.append(Spacer(1, 0.12 * inch))


def build_pdf():
    doc = SimpleDocTemplate(
        OUTPUT_PATH,
        pagesize=letter,
        rightMargin=0.65 * inch,
        leftMargin=0.65 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title="Profile and Redux Module Study Notes",
    )

    base_styles = getSampleStyleSheet()
    styles = {
        "Title": ParagraphStyle(
            "Title",
            parent=base_styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=24,
            textColor=colors.HexColor("#0f172a"),
            spaceAfter=10,
        ),
        "Subtitle": ParagraphStyle(
            "Subtitle",
            parent=base_styles["BodyText"],
            fontName="Helvetica",
            fontSize=10.5,
            leading=15,
            textColor=colors.HexColor("#475569"),
            spaceAfter=16,
        ),
        "SectionTitle": ParagraphStyle(
            "SectionTitle",
            parent=base_styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=14,
            leading=18,
            textColor=colors.HexColor("#1d4ed8"),
            spaceBefore=8,
            spaceAfter=4,
        ),
        "BodyBullet": ParagraphStyle(
            "BodyBullet",
            parent=base_styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.1,
            leading=12.8,
            leftIndent=12,
            firstLineIndent=-8,
            textColor=colors.HexColor("#334155"),
            spaceAfter=3,
        ),
        "Small": ParagraphStyle(
            "Small",
            parent=base_styles["BodyText"],
            fontName="Helvetica",
            fontSize=8.8,
            leading=12,
            textColor=colors.HexColor("#475569"),
        ),
    }

    story = []
    story.append(Paragraph("Profile, Redux Auth, Logout, and Documents Update", styles["Title"]))
    story.append(
        Paragraph(
            "Study notes for the Property Management System React project. This PDF explains what was changed, why Redux was added, how the files connect, and what Supabase SQL is needed.",
            styles["Subtitle"],
        )
    )

    add_section(
        story,
        "1. Why Redux Was Introduced",
        [
            "Auth and profile data is now shared by dashboard, documents, profile pages, sidebar, header, and logout.",
            "Before Redux, each protected page fetched the same Supabase profile separately, which caused duplicate requests and repeated loading/error logic.",
            "Redux now stores the logged-in user once and gives every page one global source of truth.",
        ],
        styles,
    )

    add_section(
        story,
        "2. Redux Files Created",
        [
            "src/redux/store.js creates the global Redux store and registers the auth reducer.",
            "src/redux/slices/authSlice.js stores currentUser, profile, role, loading, error, sessionChecked, and isAuthenticated.",
            "main.jsx wraps the React app with Provider so all components can access Redux.",
            "App.jsx dispatches loadCurrentSession once when the app opens, so browser refresh keeps the user logged in.",
        ],
        styles,
    )

    table_data = [
        ["Redux field", "Purpose"],
        ["currentUser", "Supabase Auth user object, including id and email."],
        ["profile", "Application profile row from public.profiles."],
        ["role", "Controls tenant/manager routes and permissions."],
        ["isAuthenticated", "Tells protected pages whether a user is logged in."],
        ["loading", "Shows login, session, and save loading states."],
        ["sessionChecked", "Prevents protected pages from redirecting before session restore finishes."],
        ["error", "Stores auth/profile errors in one place."],
    ]
    table = Table(table_data, colWidths=[1.65 * inch, 5.0 * inch])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dbeafe")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.8),
                ("LEADING", (0, 0), (-1, -1), 11),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 0.18 * inch))

    add_section(
        story,
        "3. Profile Module",
        [
            "Added /tenant/profile and /manager/profile routes.",
            "Tenant profile displays full name, email, building ID, floor, flat number, phone, emergency contact, and family members.",
            "Manager profile displays full name, email, phone, house address, and age.",
            "For now, all displayed profile fields are editable as requested.",
            "Email updates go through Supabase Auth. Other fields are saved in public.profiles.",
            "The profile save flow now verifies Supabase returned an updated row before showing the success message.",
        ],
        styles,
    )

    add_section(
        story,
        "4. Documents Module Improvement",
        [
            "Tenant upload form now asks only for document name, document type, and file.",
            "Tenant building ID, floor, and flat number are filled automatically from Redux profile.",
            "Manager upload still allows selecting a tenant.",
            "When manager uploads for a tenant, the app uses selected tenant profile details for document metadata.",
        ],
        styles,
    )

    add_section(
        story,
        "5. Logout Flow",
        [
            "Logout is available from the profile dropdown in the shared header.",
            "Clicking Logout calls supabase.auth.signOut().",
            "After signOut succeeds, Redux clears currentUser, profile, role, and isAuthenticated.",
            "The user is redirected to the Login page.",
        ],
        styles,
    )

    add_section(
        story,
        "6. Supabase SQL Needed",
        [
            "Run supabase/profile-module.sql in the Supabase SQL Editor.",
            "It adds building_id, floor, flat_number, phone, emergency_contact, total_family_members, house_address, and age.",
            "It also adds profile RLS policies and the manager tenant dropdown function.",
            "Without this SQL, login can still work, but saving new profile fields will fail.",
            "If the app says Profile was not saved, add the profiles update RLS policy.",
        ],
        styles,
    )

    add_section(
        story,
        "7. Profile Save and RLS Lesson",
        [
            "The app originally showed success after update() even when Supabase updated zero rows.",
            "That happened because RLS can silently prevent rows from matching the update.",
            "The fix is to call update(...).select('id') and check that Supabase returned at least one updated row.",
            "If no row is returned, the app now shows an error instead of updating Redux optimistically.",
            "Required policies are: Users can read own profile, Users can update own profile, and Manager can read tenant profiles.",
        ],
        styles,
    )

    add_section(
        story,
        "8. Important Files Changed",
        [
            "src/redux/store.js and src/redux/slices/authSlice.js contain global auth/profile state.",
            "src/components/profile/ProfileForm.jsx contains reusable tenant and manager profile UI.",
            "src/components/layout/PortalLayout.jsx contains Profile navigation and Logout.",
            "src/services/documentService.js handles document uploads and auto-filled metadata.",
            "src/pages/Tenant/Documents/TenantDocuments.jsx and src/pages/Manager/Documents/ManagerDocuments.jsx now use Redux auth/profile state.",
        ],
        styles,
    )

    story.append(Paragraph("Verification completed with npm run lint and npm run build.", styles["Small"]))
    doc.build(story)


if __name__ == "__main__":
    build_pdf()
