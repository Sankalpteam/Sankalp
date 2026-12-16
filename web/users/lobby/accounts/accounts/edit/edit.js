(() => {
  async function open(account) {
    if (!account?.id) {
      toast('Account not found');
      return;
    }

    try {
      // The account details screen is rendered inside the global overlay.
      // Close it before moving into the Home sub-page so it cannot cover the edit form.
      window.closeModal?.();

      // Make sure the Home sub-page mount is visible before rendering Manual Edit.
      if (window.SankalpVibeHome?.showAddAccount) {
        await window.SankalpVibeHome.showAddAccount({
          push: false
        });
      }

      if (!window.SankalpVibeAddAccount?.showManual) {
        throw new Error(
          'Edit account feature is unavailable.'
        );
      }

      return await window.SankalpVibeAddAccount.showManual({
        push: true,
        id: account.id,
        prefill: account
      });
    } catch (error) {
      console.error(
        'Sankalp account edit navigation failed:',
        error
      );
      toast(
        error?.message ||
          'Could not open Edit Account'
      );
    }
  }

  window.SankalpVibeAccountEdit = {
    open
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpAccountEdit = window.SankalpVibeAccountEdit;
