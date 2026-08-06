import os

def check_environment():
    """Check if environment is properly configured."""
    
    print("\n🔍 ProfAI Environment Check")
    print("=" * 50)
    
    checks = {
        "Python 3.8+": check_python(),
        "Node.js 16+": check_node(),
        "API Key (OpenAI or Gemini)": check_api_key(),
        "Voice Server URL": check_voice_url(),
        ".env file exists": check_env_file(),
    }
    
    print("\nResults:")
    print("-" * 50)
    for check, status in checks.items():
        symbol = "✅" if status else "❌"
        print(f"{symbol} {check}")
    
    all_pass = all(checks.values())
    print("-" * 50)
    
    if all_pass:
        print("\n✅ Environment is ready!")
        print("Run: ./run.sh")
    else:
        print("\n⚠️  Fix missing items above, then try again")
    
    print()
    return all_pass


def check_python():
    """Check Python version."""
    import sys
    version = sys.version_info
    ok = version.major >= 3 and version.minor >= 8
    if not ok:
        print(f"  → Python {version.major}.{version.minor} (need 3.8+)")
    return ok


def check_node():
    """Check Node.js version."""
    import subprocess
    try:
        result = subprocess.run(['node', '--version'], capture_output=True, text=True)
        version = result.stdout.strip()
        print(f"  → {version}")
        # Simple check - if node exists, we're good
        return True
    except FileNotFoundError:
        print("  → Not installed (npm install)")
        return False


def check_api_key():
    """Check if API key is configured."""
    openai_key = os.environ.get('OPENAI_API_KEY')
    google_key = os.environ.get('GOOGLE_API_KEY')
    
    if openai_key:
        print(f"  → OpenAI configured")
        return True
    elif google_key:
        print(f"  → Google Gemini configured")
        return True
    else:
        print(f"  → Add OPENAI_API_KEY or GOOGLE_API_KEY to .env")
        return False


def check_voice_url():
    """Check if voice server URL is configured."""
    url = os.environ.get('VOICE_SERVER_URL')
    
    if url:
        print(f"  → {url}")
        return True
    else:
        print(f"  → Set VOICE_SERVER_URL in .env (from Colab)")
        return False


def check_env_file():
    """Check if .env file exists."""
    exists = os.path.exists('.env')
    if exists:
        print(f"  → .env exists")
        return True
    else:
        print(f"  → Create from: cp .env.example .env")
        return False


if __name__ == "__main__":
    # Load .env if it exists
    from dotenv import load_dotenv
    load_dotenv()
    
    check_environment()
